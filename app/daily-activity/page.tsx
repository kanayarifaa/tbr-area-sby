import { redirect } from "next/navigation";

/** Legacy route — Activity Tools now lives at /activity/tools. */
export default function DailyActivityRedirect() {
  redirect("/activity/tools");
}
