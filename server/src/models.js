import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['lost', 'found'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 90 },
    category: {
      type: String,
      enum: ['Electronics', 'Bags', 'Keys', 'Clothing', 'Cards', 'Books', 'Other'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 700 },
    location: { type: String, required: true, trim: true, maxlength: 100 },
    occurredAt: { type: Date, required: true },
    verificationDetails: { type: String, trim: true, maxlength: 500, select: false },
    status: { type: String, enum: ['open', 'returned', 'closed'], default: 'open', index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

itemSchema.index({ title: 'text', description: 'text', location: 'text' });

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    responseDetails: { type: String, required: true, trim: true, maxlength: 700, select: false },
    status: {
      type: String,
      enum: ['pending', 'meetup', 'approved', 'declined'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true },
);

claimSchema.index({ item: 1, claimant: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
export const Item = mongoose.model('Item', itemSchema);
export const Claim = mongoose.model('Claim', claimSchema);
