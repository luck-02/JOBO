import { redirect } from "next/navigation";

// Les Tips sont devenus la rubrique Conseils (articles) de l'accompagnement.
export default function Tips() {
  redirect("/conseils/articles");
}
