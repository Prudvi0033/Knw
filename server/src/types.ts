import type { Project } from "./models/project.model";

export type AuthEnv = { Variables: { userId: string } };
export type ProjectEnv = { Variables: { userId: string; project: Project } };
