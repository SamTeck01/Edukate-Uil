import { LegalPage } from "../legal-page";

export const metadata = { title: "About — edukate" };

export default function AboutPage() {
  return (
    <LegalPage title="About edukate">
      <p>edukate is a study platform for students of the Faculty of Physical Sciences, University of Ibadan.</p>
      <p>It brings course materials — lecture notes, slides, past questions and handouts — into one library, organised by course. Buhari, the built-in study assistant, helps you understand a material, then test yourself on it with quizzes and flashcards, and your progress shows what you have covered and what to revise.</p>
    </LegalPage>
  );
}
