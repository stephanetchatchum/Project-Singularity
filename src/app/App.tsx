import { createHashRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "./AppShell";
import { Dashboard } from "../pages/Dashboard";
import { Projects } from "../pages/Projects";
import { ProjectDetail } from "../pages/ProjectDetail";
import { Knowledge } from "../pages/Knowledge";
import { Lab, Experiment } from "../pages/Lab";
import { Progress } from "../pages/Progress";
import { Review } from "../pages/Review";
import { Studio } from "../pages/Studio";
import { LessonPage } from "../pages/Lesson";
import { System } from "../pages/System";
import { Build } from "../pages/Build";
import { Session } from "../pages/Session";

// Hash routing keeps every page reachable offline from the single cached index.html.
const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <Dashboard /> },
      { path: "/projects", element: <Projects /> },
      { path: "/projects/:projectId", element: <ProjectDetail /> },
      { path: "/studio", element: <Studio /> },
      { path: "/studio/:lessonId", element: <LessonPage /> },
      { path: "/lab", element: <Lab /> },
      { path: "/lab/:experimentId", element: <Experiment /> },
      { path: "/knowledge", element: <Knowledge /> },
      { path: "/progress", element: <Progress /> },
      { path: "/review", element: <Review /> },
      { path: "/system", element: <System /> },
      { path: "/build/:projectId", element: <Build /> },
      { path: "/session", element: <Session /> },
      { path: "/session/:projectId", element: <Session /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
