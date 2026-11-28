import "server-only";

import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export type GwsFile = {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime: string;
  webViewLink: string;
};

export type GwsEmail = {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet?: string;
};

export type GwsEvent = {
  id: string;
  summary: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  status: string;
};

async function runGws(command: string): Promise<Record<string, unknown> | null> {
  try {
    const { stdout } = await execAsync(`gws ${command} --format json`);
    const jsonStart = stdout.indexOf("{");
    if (jsonStart === -1) return null;
    return JSON.parse(stdout.substring(jsonStart));
  } catch (err) {
    console.error(`GWS Error (${command}):`, err);
    return null;
  }
}

export async function listGwsDriveFiles(): Promise<GwsFile[]> {
  const data = await runGws(
    `drive files list --params '{"q":"trashed = false","fields":"files(id,name,mimeType,size,modifiedTime,webViewLink)","orderBy":"folder,name"}'`
  );
  return (data?.files as GwsFile[]) ?? [];
}

export async function listGwsInbox(): Promise<GwsEmail[]> {
  const data = await runGws(`gmail +triage`);
  return (data?.messages as GwsEmail[]) ?? [];
}

export async function listGwsCalendarEvents(): Promise<GwsEvent[]> {
  const data = await runGws(
    `calendar events list --params '{"calendarId":"primary","singleEvents":true,"maxResults":50}'`
  );
  return (data?.items as GwsEvent[]) ?? [];
}
