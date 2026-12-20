CREATE INDEX "attachments_message_idx" ON "attachments" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "attachments_dm_idx" ON "attachments" USING btree ("dm_id");--> statement-breakpoint
CREATE INDEX "dm_sender_receiver_created_idx" ON "direct_messages" USING btree ("sender_id","receiver_id","created_at");--> statement-breakpoint
CREATE INDEX "dm_receiver_sender_created_idx" ON "direct_messages" USING btree ("receiver_id","sender_id","created_at");--> statement-breakpoint
CREATE INDEX "message_reactions_message_idx" ON "message_reactions" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "messages_channel_created_idx" ON "messages" USING btree ("channel_id","created_at");