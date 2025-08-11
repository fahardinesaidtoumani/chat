// Types principaux pour l'application Chat FhrCreate

// Types utilisateur
export interface User {
  id: string;
  username: string;
  displayName?: string;
  shortId: string;
  avatar?: string; // URL de l'avatar utilisateur
  isOnline: boolean;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Types d'authentification WebAuthn
export interface WebAuthnCredential {
  id: string;
  credentialID: string;
  credentialPublicKey: ArrayBuffer;
  counter: number;
  credentialDeviceType: string;
  credentialBackedUp: boolean;
  transports: AuthenticatorTransport[];
  userId: string;
}

// Types de conversation
export interface Conversation {
  id: string;
  type: 'DIRECT' | 'GROUP';
  name?: string;
  participants: ConversationParticipant[];
  messages: Message[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationParticipant {
  id: string;
  userId: string;
  user: User;
  conversationId: string;
  lastReadAt?: Date;
  joinedAt: Date;
}

// Types de message
export interface Message {
  id: string;
  content: string;
  type: MessageType;
  senderId: string;
  sender: User;
  receiverId?: string;
  receiver?: User;
  conversationId: string;
  status: MessageStatus;
  readAt?: Date;
  replyToId?: string;
  replyTo?: Message;
  metadata?: MessageMetadata;
  createdAt: Date;
  updatedAt: Date;
  // Ajout pour support média
  mediaUrl?: string;
  mediaType?: string;
}

export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'AUDIO' | 'VIDEO' | 'SYSTEM';
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

// Métadonnées des messages (pour futurs types de contenu)
export interface MessageMetadata {
  // Pour les fichiers
  fileName?: string;
  fileSize?: number;
  mimeType?: string;

  // Pour les images/vidéos
  width?: number;
  height?: number;
  duration?: number;

  // Pour les messages système
  systemType?: 'USER_JOINED' | 'USER_LEFT' | 'CONVERSATION_CREATED';

  // Pour les réactions futures
  reactions?: MessageReaction[];
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  user: User;
  createdAt: Date;
}

// Types de contact
export interface Contact {
  id: string;
  userId: string;
  contactId: string;
  contact: User;
  nickname?: string;
  isFavorite: boolean;
  isBlocked: boolean;
  createdAt: Date;
}

// Types pour Socket.io events
export interface ServerToClientEvents {
  // Messages
  'message:new': (message: Message) => void;
  'message:update': (message: Message) => void;
  'message:read': (messageId: string, readAt: Date) => void;

  // Typing indicators
  'typing:start': (userId: string, conversationId: string) => void;
  'typing:stop': (userId: string, conversationId: string) => void;

  // Statuts utilisateur
  'user:online': (userId: string) => void;
  'user:offline': (userId: string, lastSeen: Date) => void;
  'user:avatar-updated': (data: { userId: string; avatar: string; displayName: string }) => void;

  // Conversations
  'conversation:update': (conversation: Conversation) => void;
  'conversation:new': (conversation: Conversation) => void;

  // Notifications
  'notification:new': (notification: PushNotification) => void;

  // Appels vocaux
  'call:initiate': (callData: CallInitiation) => void;
  'call:initiated': (data: { callId: string; status: string; recipient: User }) => void;
  'call:accept': (data: { callId: string; from: string }) => void;
  'call:reject': (data: { callId: string; from: string; reason?: string }) => void;
  'call:offer': (data: WebRTCOffer) => void;
  'call:answer': (data: WebRTCAnswer) => void;
  'call:ice-candidate': (data: WebRTCIceCandidate) => void;
  'call:end': (data: { callId: string; from: string; duration?: number }) => void;
  'call:mute': (data: { callId: string; from: string; isMuted: boolean }) => void;
  'call:video-toggle': (data: { callId: string; from: string; isVideoEnabled: boolean }) => void;
}

export interface ClientToServerEvents {
  // Messages
  'message:send': (content: string, conversationId: string, replyToId?: string, type?: MessageType, metadata?: MessageMetadata) => void;
  'message:read': (messageId: string) => void;

  // Typing indicators
  'typing:start': (conversationId: string) => void;
  'typing:stop': (conversationId: string) => void;

  // Conversations
  'conversation:join': (conversationId: string) => void;
  'conversation:leave': (conversationId: string) => void;

  // Authentification
  'auth:connect': (token: string) => void;

  // Profil
  'profile:avatar-updated': (userData: { avatar: string; displayName: string }) => void;

  // Heartbeat pour maintenir la connexion
  'heartbeat': () => void;

  // Appels vocaux
  'call:initiate': (callData: CallInitiation) => void;
  'call:accept': (data: { callId: string; from: string }) => void;
  'call:reject': (data: { callId: string; from: string; reason?: string }) => void;
  'call:offer': (data: WebRTCOffer) => void;
  'call:answer': (data: WebRTCAnswer) => void;
  'call:ice-candidate': (data: WebRTCIceCandidate) => void;
  'call:end': (data: { callId: string; from: string; duration?: number }) => void;
  'call:mute': (data: { callId: string; from: string; isMuted: boolean }) => void;
  'call:video-toggle': (data: { callId: string; from: string; isVideoEnabled: boolean }) => void;
}

// Types pour les notifications push
export interface PushSubscription {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  isActive: boolean;
  createdAt: Date;
}

export interface PushNotification {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  tag?: string;
  data?: {
    conversationId?: string;
    messageId?: string;
    userId?: string;
    action?: 'message' | 'call' | 'system';
  };
  actions?: NotificationAction[];
}

export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

// Types pour WebAuthn
export interface WebAuthnRegistrationResponse {
  credential: PublicKeyCredential;
  user: User;
  verified: boolean;
}

export interface WebAuthnAuthenticationResponse {
  credential: PublicKeyCredential;
  user: User;
  verified: boolean;
}

// Types pour les stores Zustand
export interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User) => Promise<void>;
  register: (username: string, credential: PublicKeyCredential) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
}

export interface ChatStore {
  conversations: Conversation[];
  activeConversation: string | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, string[]>; // conversationId -> userIds[]
  onlineUsers: Set<string>;
  isLoadingConversations: boolean;

  // Actions
  loadConversations: (userId: string) => Promise<void>;
  setActiveConversation: (conversationId: string | null) => void;
  addConversation: (conversation: Conversation) => void;
  addMessage: (message: Message) => void;
  updateMessage: (message: Message) => void;
  markAsRead: (messageId: string) => void;
  setTyping: (userId: string, conversationId: string, isTyping: boolean) => void;
  setUserOnline: (userId: string, isOnline: boolean) => void;
  updateAllUsersStatus: () => Promise<void>;
  loadMoreMessages: (conversationId: string) => Promise<void>;
}

export interface ContactStore {
  contacts: Contact[];
  isLoading: boolean;
  addContact: (contactId: string) => Promise<void>;
  removeContact: (contactId: string) => Promise<void>;
  toggleFavorite: (contactId: string) => Promise<void>;
  blockContact: (contactId: string) => Promise<void>;
}

// Types pour les appels WebRTC
export interface CallState {
  callId: string;
  isActive: boolean;
  status: 'idle' | 'calling' | 'ringing' | 'connected' | 'ended' | 'failed';
  type: 'voice' | 'video';
  isIncoming: boolean;
  conversationId: string;
  participants: {
    caller: User;
    recipient: User;
  };
  localStream?: MediaStream;
  remoteStream?: MediaStream;
  isMuted: boolean;
  isVideoEnabled: boolean;
  duration: number; // en secondes
  startTime?: Date;
  endTime?: Date;
}

export interface CallInitiation {
  conversationId: string;
  callId: string;
  from: User;
  to: User;
  type: 'voice' | 'video';
}

export interface WebRTCOffer {
  callId: string;
  conversationId: string;
  from: string;
  to: string;
  type: 'voice' | 'video';
  offer: RTCSessionDescriptionInit;
}

export interface WebRTCAnswer {
  callId: string;
  conversationId: string;
  from: string;
  to: string;
  answer: RTCSessionDescriptionInit;
}

export interface WebRTCIceCandidate {
  callId: string;
  conversationId: string;
  from: string;
  to: string;
  candidate: RTCIceCandidateInit;
}

export interface CallEvents {
  'call:initiate': CallInitiation;
  'call:offer': WebRTCOffer;
  'call:answer': WebRTCAnswer;
  'call:ice-candidate': WebRTCIceCandidate;
  'call:accept': { callId: string; from: string };
  'call:reject': { callId: string; from: string; reason?: string };
  'call:end': { callId: string; from: string; duration?: number };
  'call:mute': { callId: string; from: string; isMuted: boolean };
  'call:video-toggle': { callId: string; from: string; isVideoEnabled: boolean };
}

// Types d'erreur
export interface AppError {
  code: string;
  message: string;
  details?: unknown;
}

export type ErrorCode =
  | 'AUTH_FAILED'
  | 'WEBAUTHN_NOT_SUPPORTED'
  | 'CONNECTION_FAILED'
  | 'MESSAGE_SEND_FAILED'
  | 'USER_NOT_FOUND'
  | 'CONVERSATION_NOT_FOUND'
  | 'PERMISSION_DENIED';