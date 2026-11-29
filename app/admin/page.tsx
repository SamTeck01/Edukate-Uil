import { redirect } from "next/navigation";

// A-01 Overview is built in T5.6; until then staff land on the review queue.
export default function AdminHome() { redirect("/admin/review"); }
