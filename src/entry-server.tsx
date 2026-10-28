import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import type { BootstrapData } from "./api";

export function renderPage(location: string, initialData: BootstrapData) {
  return renderToString(
    <StaticRouter location={location}>
      <App initialData={initialData} />
    </StaticRouter>,
  );
}
