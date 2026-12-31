import { BrowserRouter } from "react-router-dom";
import React, { useEffect } from "react";
import Pages from "./pages";
import { useThemeStore } from "./stores";
import { applyTheme } from "./utils/theme.utils";
import OfflineBanner from "./components/Base/OfflineBanner";
import SessionNotice from "./components/Base/SessionNotice";

function App() {
  const { theme } = useThemeStore();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <React.Fragment>
      <OfflineBanner />
      <SessionNotice />
      <BrowserRouter>
        <Pages />
      </BrowserRouter>
    </React.Fragment>
  );
}

export default App;
