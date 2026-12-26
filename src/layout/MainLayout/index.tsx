import { Outlet } from "react-router-dom";
import type { JSX } from "react";

export default function MainLayout(): JSX.Element {
  return (
    <div>
      <div>Main Layout</div>
      <Outlet />
    </div>
  );
}
