from fastapi import APIRouter, HTTPException, status, Depends, WebSocket, WebSocketDisconnect, Request
from .. import schemas, models
from ..database import get_db
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..rpi_gpio_module import set_servo_angle
import cv2
import platform
import asyncio

if platform.system() != 'Windows' and platform.system() != 'Darwin':
    from picamera2 import Picamera2 # type: ignore

router = APIRouter(prefix='/gpio', tags=['gpio'])

@router.get('/servo-angle', response_model=schemas.ServoAngleResponse)
def get_servo_angles(db: Session = Depends(get_db)):
    servo_angles =  db.query(models.ServoAngles).filter(models.ServoAngles.id == 1).first()

    if not servo_angles:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Servo Angle Data is not Found.'
        )
    
    return servo_angles

@router.post('/servo-angle', response_model=schemas.ServoAngleResponse)
def record_servo_angles(servo_angles: schemas.ServoAngleRecordRequest, db: Session = Depends(get_db)):
    servo_angles = models.ServoAngles(**servo_angles.model_dump(), id=1)

    try:
        db.add(servo_angles)
        db.commit()
        db.refresh(servo_angles)
        return servo_angles
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='Servo Angle Record already Exists.'
        )
    
@router.websocket('/ws-servo')
async def servo_websocket_endpoint(websocket: WebSocket, db: Session = Depends(get_db)):
    await websocket.accept()
    print('Servo Websocket Connected!')
    try:
        while True:
            data = await websocket.receive_json()
            set_servo_angle(data['angle'], data['servo_channel'])
            update_servo_angles(db, data)
    except WebSocketDisconnect:
        print('Servo Websocket Disconnected!')

@router.websocket('/cam')
async def stream_camera(websocket: WebSocket):
    await websocket.accept()
    print('Camera Websocket Connected!')
    await capture_live_camera_feed(
        websocket, 
        is_rpi= (platform.system() != 'Windows' and platform.system() != 'Darwin')
    )

def update_servo_angles(db: Session, data: dict):
    channel = f'channel_{data['servo_channel']}'
    servo_angle_query = db.query(models.ServoAngles).filter(models.ServoAngles.id == 1)
    
    if not servo_angle_query.first():
        print('ERROR: Servo Angle Storage Not Found.')

    servo_angle_query.update({channel: data['angle']}, synchronize_session=False)
    db.commit()


async def capture_live_camera_feed(websocket: WebSocket, is_rpi: bool):
    if is_rpi:
        picam2 = None

        try:
            picam2 = Picamera2()
            picam2.start()

            while True:
                frame_rgb = picam2.capture_array()
                frame_bgr = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2BGR)

                ret, buffer = cv2.imencode('.jpeg', frame_bgr)

                if not ret:
                    continue

                frame = buffer.tobytes()
                await websocket.send_bytes(frame)
                await asyncio.sleep(0.03)

        except WebSocketDisconnect:
            print('Camera Websocket Disconnected!')

        except Exception as e:
            print(f'Camera Websocket Error: {e}')

        finally:
            if picam2 is not None:
                try:
                    picam2.stop()
                except Exception as e:
                    print(f'Camera stop error: {e}')

                try:
                    picam2.close()
                    print('Camera Hardware Released.')
                except Exception as e:
                    print(f'Camera close error: {e}')

    else:
        camera = None

        try:
            camera = cv2.VideoCapture(cv2.CAP_ANY)

            while True:
                success, frame = camera.read()

                if not success:
                    await asyncio.sleep(0.1)
                    continue

                ret, buffer = cv2.imencode('.jpeg', frame)

                if not ret:
                    continue

                frame = buffer.tobytes()
                await websocket.send_bytes(frame)
                await asyncio.sleep(0.03)

        except WebSocketDisconnect:
            print('Camera Websocket Disconnected!')

        except Exception as e:
            print(f'Camera Websocket Error: {e}')

        finally:
            if camera is not None:
                camera.release()
                print('Camera Hardware Released.')

