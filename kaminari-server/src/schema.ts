import { sql } from 'drizzle-orm'
import { pgTable, text, timestamp, pgEnum, unique, uniqueIndex, index, integer } from 'drizzle-orm/pg-core'

export const roleEnum = pgEnum('role', ['ADMIN', 'MEMBER'])
export const channelTypeEnum = pgEnum('channel_type', ['TEXT', 'VOICE'])
export const friendStatusEnum = pgEnum('friend_status', ['PENDING', 'ACCEPTED', 'BLOCKED'])
export const readTargetEnum = pgEnum('read_target', ['CHANNEL', 'DM'])

export const users = pgTable('users', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    username: text('username').notNull().unique(),
    email: text('email').notNull().unique(),
    password: text('password').notNull(),
    avatar: text('avatar'),
    createdAt: timestamp('created_at').defaultNow()
}, (t) => [uniqueIndex('users_username_lower_idx').on(sql`lower(${t.username})`)])

export const servers = pgTable('servers', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: text('name').notNull(),
    icon: text('icon'),
    ownerId: text('owner_id').notNull().references(() => users.id),
    createdAt: timestamp('created_at').defaultNow()
})

export const serverMembers = pgTable('server_members', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id),
    serverId: text('server_id').notNull().references(() => servers.id, { onDelete: 'cascade' }),
    role: roleEnum('role').notNull().default('MEMBER')
}, (t) => [unique().on(t.userId, t.serverId)])

export const serverBans = pgTable('server_bans', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    serverId: text('server_id').notNull().references(() => servers.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    bannedBy: text('banned_by').notNull().references(() => users.id),
    reason: text('reason'),
    createdAt: timestamp('created_at').defaultNow()
}, (t) => [unique().on(t.serverId, t.userId)])

export const channels = pgTable('channels', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: text('name').notNull(),
    type: channelTypeEnum('type').notNull().default('TEXT'),
    serverId: text('server_id').notNull().references(() => servers.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow()
})

export const messages = pgTable('messages', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    content: text('content').notNull(),
    userId: text('user_id').notNull().references(() => users.id),
    channelId: text('channel_id').notNull().references(() => channels.id, { onDelete: 'cascade' }),
    replyToId: text('reply_to_id'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
}, (t) => [index('messages_channel_created_idx').on(t.channelId, t.createdAt)])

export const messageReactions = pgTable('message_reactions', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    messageId: text('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull()
}, (t) => [
    unique().on(t.messageId, t.userId, t.emoji),
    index('message_reactions_message_idx').on(t.messageId),
])

export const directMessages = pgTable('direct_messages', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    content: text('content').notNull(),
    senderId: text('sender_id').notNull().references(() => users.id),
    receiverId: text('receiver_id').notNull().references(() => users.id),
    replyToId: text('reply_to_id'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
}, (t) => [
    index('dm_sender_receiver_created_idx').on(t.senderId, t.receiverId, t.createdAt),
    index('dm_receiver_sender_created_idx').on(t.receiverId, t.senderId, t.createdAt),
])

export const attachments = pgTable('attachments', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    url: text('url').notNull(),
    filename: text('filename').notNull(),
    mimeType: text('mime_type').notNull(),
    size: integer('size').notNull(),
    messageId: text('message_id').references(() => messages.id, { onDelete: 'cascade' }),
    dmId: text('dm_id').references(() => directMessages.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow()
}, (t) => [
    index('attachments_message_idx').on(t.messageId),
    index('attachments_dm_idx').on(t.dmId),
])

export const readStates = pgTable('read_states', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    targetType: readTargetEnum('target_type').notNull(),
    targetId: text('target_id').notNull(),
    lastReadAt: timestamp('last_read_at').defaultNow().notNull()
}, (t) => [unique().on(t.userId, t.targetType, t.targetId)])

export const friends = pgTable('friends', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    senderId: text('sender_id').notNull().references(() => users.id),
    receiverId: text('receiver_id').notNull().references(() => users.id),
    status: friendStatusEnum('status').notNull().default('PENDING')
}, (t) => [unique().on(t.senderId, t.receiverId)])

export const invites = pgTable('invites', {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    code: text('code').notNull().unique(),
    serverId: text('server_id').notNull().references(() => servers.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull().references(() => users.id),
    expiresAt: timestamp('expires_at'),
    maxUses: integer('max_uses'),
    uses: integer('uses').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow()
})
