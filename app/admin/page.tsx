import { redirect } from "next/navigation";

/** The dashboard moved to /dash. */
export default function AdminPage() {
  redirect("/dash");
}
