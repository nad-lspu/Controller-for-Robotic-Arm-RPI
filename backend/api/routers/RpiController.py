from fastapi import APIRouter, HTTPException, status, Depends, WebSocket, WebSocketDisconnect, Request
from .. import schemas, models
from ..database import get_db
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..rpi_gpio_module import set_servo_angle
from threading import Lock
import cv2
import platform
import asyncio

if platform.system() != 'Windows' and platform.system() != 'Darwin':
    from picamera2 import Picamera2 # type: ignore

router = APIRouter(prefix='/gpio', tags=['gpio'])

# Vision color detection settings
detection_enabled = False
selected_detection_color = 'red'

_detection_lock = Lock()


def get_detection_settings():
    with _detection_lock:
        return detection_enabled, selected_detection_color
    

def apply_color_detection(frame, color: str):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

    color_ranges = {
        'red': [
            ((0, 100, 100), (10, 255, 255)),
            ((160, 100, 100), (179, 255, 255)),
        ],
        'green': [
            ((35, 80, 50), (85, 255, 255)),
        ],
        'blue': [
            ((90, 80, 50), (130, 255, 255)),
        ],
        'yellow': [
            ((20, 100, 100), (35, 255, 255)),
        ],
    }

    if color not in color_ranges:
        return frame

    mask = None

    for lower, upper in color_ranges[color]:
        current_mask = cv2.inRange(hsv, lower, upper)

        if mask is None:
            mask = current_mask
        else:
            mask = cv2.bitwise_or(mask, current_mask)

    contours, _ = cv2.findContours(
        mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )

    for contour in contours:
        if cv2.contourArea(contour) < 500:
            continue

        x, y, width, height = cv2.boundingRect(contour)

        cv2.rectangle(
            frame,
            (x, y),
            (x + width, y + height),
            (0, 255, 0),
            2
        )

        cv2.putText(
            frame,
            color.upper(),
            (x, max(y - 10, 20)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (0, 255, 0),
            2
        )

    return frame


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

@router.post('/detection')
def set_detection_settings(settings: dict):
    global detection_enabled, selected_detection_color

    enabled = settings.get('enabled')
    color = settings.get('color', 'red')

    if not isinstance(enabled, bool):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Invalid detection status.'
        )

    if color not in ['red', 'green', 'blue', 'yellow']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Unsupported detection color.'
        )

    with _detection_lock:
        detection_enabled = enabled
        selected_detection_color = color

        return {
            'enabled': detection_enabled,
            'color': selected_detection_color
        }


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

                enabled, color = get_detection_settings()

                if enabled:
                    frame_bgr = apply_color_detection(frame_bgr, color)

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

                enabled, color = get_detection_settings()

                if enabled:
                    frame = apply_color_detection(frame, color)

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

