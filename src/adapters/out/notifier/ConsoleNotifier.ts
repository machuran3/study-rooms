import { NotificationMessage, Notifier } from "../../../core/ports/out/Notifier.js";

export class ConsoleNotifier implements Notifier {
  public async notify(message: NotificationMessage): Promise<void> {
    console.log(
      `[NOTIFICATION ${message.timestamp}] To: ${message.recipientName} <${message.recipientEmail}> | ${message.subject} | ${message.body}`,
    );
  }
}
