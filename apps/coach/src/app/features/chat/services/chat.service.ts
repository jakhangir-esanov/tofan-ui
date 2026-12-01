import { Injectable, inject } from '@angular/core';
import { ApiClient } from '@core/http/api-client';
import { Conversation, Message } from '../models/chat';
import { MessageEdit } from '../models/chat-edit';
import {
  ConversationMessagesResponse,
  ConversationResponse,
  EditMessageRequest,
  MessageEditedResponse,
  MessageResponse,
  OpenConversationResponse,
  SendMessageRequest,
} from './chat.dto';
import { toConversation, toMessage, toMessageEdit } from './chat.mapper';

const CHAT = '/chat/conversations';
const FOR_EVERYONE = 'ForEveryone';

function messagePath(conversationId: string, messageId: string): string {
  return `${CHAT}/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`;
}

export interface MessagesPage {
  readonly messages: readonly Message[];
  readonly otherReadUpTo: Date | null;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly api = inject(ApiClient);
  private readonly apiUrl = (path: string): string => this.api.url(path);

  async conversations(): Promise<Conversation[]> {
    const responses = await this.api.get<ConversationResponse[]>(CHAT);
    return responses.map((response) => toConversation(response, this.apiUrl));
  }

  open(userId: string): Promise<OpenConversationResponse> {
    return this.api.post<OpenConversationResponse>(`${CHAT}/with/${encodeURIComponent(userId)}`);
  }

  async messages(conversationId: string, limit: number, before?: Date): Promise<MessagesPage> {
    const response = await this.api.get<ConversationMessagesResponse>(
      `${CHAT}/${encodeURIComponent(conversationId)}/messages`,
      {
        Limit: limit,
        Before: before?.toISOString(),
      },
    );
    return {
      messages: (response.messages ?? []).map((message) => toMessage(message, this.apiUrl)),
      otherReadUpTo:
        response.otherReadUpToUtc === null ? null : new Date(response.otherReadUpToUtc),
    };
  }

  async send(
    conversationId: string,
    text: string,
    attachments: readonly string[] = [],
    replyToMessageId: string | null = null,
  ): Promise<Message> {
    const request: SendMessageRequest = { text, attachments: [...attachments], replyToMessageId };
    return toMessage(
      await this.api.post<MessageResponse>(
        `${CHAT}/${encodeURIComponent(conversationId)}/messages`,
        request,
      ),
      this.apiUrl,
    );
  }

  async edit(conversationId: string, messageId: string, text: string): Promise<MessageEdit | null> {
    const request: EditMessageRequest = { text };
    return toMessageEdit(
      await this.api.put<MessageEditedResponse>(messagePath(conversationId, messageId), request),
    );
  }

  async delete(conversationId: string, messageId: string): Promise<void> {
    await this.api.delete(messagePath(conversationId, messageId));
  }

  async deleteConversation(conversationId: string, forEveryone: boolean): Promise<void> {
    await this.api.delete(
      `${CHAT}/${encodeURIComponent(conversationId)}?${FOR_EVERYONE}=${String(forEveryone)}`,
    );
  }

  async markRead(conversationId: string): Promise<void> {
    await this.api.post(`${CHAT}/${encodeURIComponent(conversationId)}/read`);
  }
}
