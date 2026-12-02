
import type { IconType } from "react-icons";
import clsx from "clsx";
import "./NavDrawer.css";

interface ItemData {
  icon: IconType;
  title: string;
}

interface NavDrawerMenuProps {
  items: ItemData[];
  activeItem: string;
  onClick: (selectedItem: string) => void;
}

interface NavDrawerItemProps {
  Icon: IconType;
  title: string;
  active: boolean;
  onClick: () => void;
}

export const NavDrawerMenu = ({
  items,
  activeItem,
  onClick,
}: NavDrawerMenuProps) => {
  return (
    <nav className="nav-drawer-menu">
      {items.map((item) => (
        <NavDrawerItem
          key={item.title}
          Icon={item.icon}
          title={item.title}
          active={activeItem === item.title}
          onClick={() => onClick(item.title)}
        />
      ))}
    </nav>
  );
};

export const NavDrawerItem = ({
  Icon,
  title,
  active,
  onClick,
}: NavDrawerItemProps) => (
  <button
    type="button"
    className={clsx("nav-drawer-item", active && "nav-active")}
    onClick={onClick}
    aria-current={active ? "page" : undefined}
  >
    <Icon className="nav-drawer-item-icon" />
    <span>{title}</span>
  </button>
);
