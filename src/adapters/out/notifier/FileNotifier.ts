import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { NotificationMessage, Notifier } from "../../../core/ports/out/Notifier.js";

export class FileNotifier implements Notifier {
  constructor(private readonly logFilePath: string) {}

  public async notify(message: NotificationMessage): Promise<void> {
    await mkdir(path.dirname(this.logFilePath), { recursive: true });
    const line = `[${message.timestamp}] To: ${message.recipientName} <${message.recipientEmail}> | ${message.subject} | ${message.body}\n`;
    await appendFile(this.logFilePath, line, "utf-8");
  }
}
