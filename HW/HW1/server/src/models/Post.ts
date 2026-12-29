import { Schema, model, type InferSchemaType } from 'mongoose';

const PostMongooseSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    username: { type: String, required: true, trim: true },
    caption: { type: String, required: true, trim: true, maxlength: 500 },
    mediaUrl: { type: String, required: true },
    clientRequestId: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

PostMongooseSchema.index({ createdAt: -1 });

export type PostDocument = InferSchemaType<typeof PostMongooseSchema>;

export interface PostRecord {
  _id: string;
  authorUid: string;
  username: string;
  caption: string;
  mediaUrl: string;
  clientRequestId: string;
  createdAt: string;
}

export const PostModel = model('Post', PostMongooseSchema);
