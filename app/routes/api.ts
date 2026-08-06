import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import apiApp from "../../server/app.js";

/**
 * Resource route: يمرر جميع طلبات /api إلى Hono داخل وظيفة Vercel نفسها.
 */
export function loader({ request }: LoaderFunctionArgs) {
  return apiApp.fetch(request);
}

export function action({ request }: ActionFunctionArgs) {
  return apiApp.fetch(request);
}
