import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';
import { AssistantCaller } from './assistant-tools';

export interface TelegramSender {
  chatId: string;
  username?: string;
}

// Match on username only until a chat id is pinned, then trust the id. Telegram usernames can
// be released and claimed by someone else; the numeric id cannot.
export async function resolveStaff(sender: TelegramSender): Promise<AssistantCaller | null> {
  const byChatId = await prisma.user.findUnique({ where: { telegramChatId: sender.chatId } });
  if (byChatId) return byChatId.active ? toCaller(byChatId) : null;

  if (!sender.username) return null;

  const byUsername = await prisma.user.findUnique({
    where: { telegramUsername: sender.username },
  });
  if (!byUsername || !byUsername.active) return null;

  // Another account already pinned this chat id, so refuse rather than move it silently.
  const claimed = await prisma.user.findFirst({
    where: { telegramChatId: sender.chatId, NOT: { id: byUsername.id } },
  });
  if (claimed) return null;

  await prisma.user.update({
    where: { id: byUsername.id },
    data: { telegramChatId: sender.chatId },
  });
  logger.info(`Linked telegram chat ${sender.chatId} to user ${byUsername.id}`);

  return toCaller(byUsername);
}

const toCaller = (user: { id: number; role: AssistantCaller['role']; firstName: string }) => ({
  id: user.id,
  role: user.role,
  name: user.firstName,
});
