import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  FileQuestion,
  Inbox,
  Eye,
  Sparkles,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { categoryIcon, formatDate, initials, relativeDate } from '../lib/presentation.js';

export function ItemCard({ item, isOwner, session, onRespond, onEdit, onClose }) {
  const Icon = categoryIcon[item.category] || Sparkles;
  const isLost = item.type === 'lost';
  return (
    <article className={`item-card ${isOwner ? 'own-card' : ''}`}>
      <div className="card-topline">
        <span className={`type-pill ${isLost ? 'lost-pill' : 'found-pill'}`}>
          <i /> {isLost ? 'LOST' : 'FOUND'}
        </span>
        <span className="posted-time">{relativeDate(item.createdAt)}</span>
      </div>
      <div className={`item-illustration ${item.category.toLowerCase()}`}>
        <span className="illustration-shape">
          <Icon size={27} strokeWidth={1.65} />
        </span>
        <span className="category-label">{item.category}</span>
        <span className="illustration-spark">✳</span>
      </div>
      <h3>{item.title}</h3>
      <p className="item-description">{item.description}</p>
      <div className="item-meta">
        <span>
          <MapPin size={14} /> {item.location}
        </span>
        <span>
          <CalendarDays size={14} /> {formatDate(item.occurredAt)}
        </span>
      </div>
      <div className="item-card-bottom">
        {isOwner ? (
          <>
            <span className={`owner-status ${item.status !== 'open' ? 'done' : ''}`}>
              <i />{' '}
              {item.status === 'returned'
                ? 'Returned'
                : item.status === 'closed'
                  ? 'Closed'
                  : 'Open'}
            </span>
            <div className="owner-controls">
              <button aria-label="Edit post" onClick={onEdit}>
                <Eye size={16} />
              </button>
              {item.status === 'open' && (
                <button aria-label="Close post" title="Close post" onClick={onClose}>
                  <CheckCircle2 size={16} />
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <span className="posted-by">
              <span className="mini-avatar">{initials(item.owner?.name)}</span>{' '}
              {item.owner?.name || 'Campus member'}
            </span>
            <button className="respond-button" onClick={onRespond}>
              {session ? 'Respond' : 'Sign in to respond'} <ArrowUpRight size={14} />
            </button>
          </>
        )}
      </div>
      {isOwner && item.verificationDetails && (
        <div className="private-note">
          <ShieldCheck size={14} />
          <span>Private verification detail saved</span>
        </div>
      )}
    </article>
  );
}

export function ClaimList({ claims, direction, onDecide, busyClaimId }) {
  if (!claims.length) return <EmptyState view={direction === 'received' ? 'received' : 'sent'} />;
  return (
    <div className="claim-list">
      {claims.map((claim) => {
        const otherPerson =
          direction === 'received' ? claim.claimant?.name : claim.item?.owner?.name;
        const isBusy = busyClaimId === claim._id;
        return (
          <article className="claim-card" key={claim._id}>
            <div className="claim-card-head">
              <span
                className={`type-pill ${claim.item?.type === 'lost' ? 'lost-pill' : 'found-pill'}`}
              >
                <i /> {claim.item?.type || 'ITEM'}
              </span>
              <span className={`claim-status status-${claim.status}`}>
                {claim.status === 'meetup' ? 'In-person check' : claim.status}
              </span>
            </div>
            <div className="claim-title-row">
              <div>
                <div className="claim-item-name">
                  {claim.item?.title || 'Post no longer available'}
                </div>
                <div className="claim-meta">
                  <MapPin size={13} /> {claim.item?.location || 'Campus'} <span>·</span>{' '}
                  {formatDate(claim.createdAt)}
                </div>
              </div>
              <span className="claim-avatar">{initials(otherPerson || 'Campus member')}</span>
            </div>
            <div className="claim-response">
              <div className="response-label">
                {direction === 'received'
                  ? `RESPONSE FROM ${otherPerson || 'CAMPUS MEMBER'}`
                  : 'YOUR PRIVATE RESPONSE'}
              </div>
              <p>{claim.responseDetails}</p>
            </div>
            {direction === 'received' && claim.item?.verificationDetails && (
              <div className="claim-check">
                <ShieldCheck size={15} />
                <span>
                  <strong>Your private check:</strong> {claim.item.verificationDetails}
                </span>
              </div>
            )}
            {direction === 'sent' && claim.status === 'meetup' && (
              <div className="meetup-hint">
                <MapPin size={15} /> The poster would like to verify this in person. Arrange a
                public campus meeting.
              </div>
            )}
            {direction === 'received' && ['pending', 'meetup'].includes(claim.status) && (
              <div className="claim-actions">
                {claim.status === 'pending' && (
                  <button
                    className="button-soft"
                    disabled={isBusy}
                    onClick={() => onDecide(claim, 'meetup')}
                  >
                    <MapPin size={15} /> Ask to meet
                  </button>
                )}
                <button
                  className="button-danger-quiet"
                  disabled={isBusy}
                  onClick={() => onDecide(claim, 'declined')}
                >
                  Decline
                </button>
                <button
                  className="button-primary button-approve"
                  disabled={isBusy}
                  onClick={() => onDecide(claim, 'approved')}
                >
                  <Check size={15} /> {isBusy ? 'Saving…' : 'Approve & mark returned'}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function EmptyState({ view, onCreate, onBrowse }) {
  const text =
    view === 'mine'
      ? [
          'Nothing posted yet',
          'When you lose or find something, create a post and help it find its way back.',
        ]
      : view === 'received'
        ? ['No responses yet', 'When someone responds to one of your posts, you’ll review it here.']
        : view === 'sent'
          ? ['No responses sent', 'Find a post that matches your item and send a private response.']
          : ['No matches this time', 'Try a different search or clear one of the filters.'];
  return (
    <div className="empty-state">
      <span className="empty-icon">
        {view === 'mine' ? (
          <FileQuestion size={23} />
        ) : view === 'received' || view === 'sent' ? (
          <Inbox size={23} />
        ) : (
          <Search size={23} />
        )}
      </span>
      <h3>{text[0]}</h3>
      <p>{text[1]}</p>
      {view === 'mine' && onCreate && (
        <button className="button-primary" onClick={onCreate}>
          <Plus size={16} /> Create a post
        </button>
      )}
      {view !== 'mine' && view !== 'received' && view !== 'sent' && onBrowse && (
        <button className="button-outline" onClick={onBrowse}>
          Clear filters
        </button>
      )}
    </div>
  );
}

export function CircleAlertIcon() {
  return <span className="alert-glyph">!</span>;
}
