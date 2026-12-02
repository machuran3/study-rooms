export interface NotificationMessage {
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
  timestamp: string;
}

export interface Notifier {
  notify(message: NotificationMessage): Promise<void>;
}
