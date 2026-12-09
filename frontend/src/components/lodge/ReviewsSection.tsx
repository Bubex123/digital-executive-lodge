"use client";

import { type FormEvent, useEffect, useState } from "react";
import UiIcon from "@/components/lodge/UiIcon";

type Review = { fullName: string; rating: number; comment: string; createdAt: string };
type ReviewData = { count: number; average: number | null; reviews: Review[] };
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

export default function ReviewsSection() {
  const [data, setData] = useState<ReviewData>({ count: 0, average: null, reviews: [] });
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function loadReviews() {
    const response = await fetch(`${apiUrl}/api/reviews`);
    const result = await response.json();
    if (response.ok) setData(result);
  }

  useEffect(() => { void loadReviews().catch(() => setMessage("Guest reviews are temporarily unavailable.")); }, []);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(false); setMessage("");
    try {
      const response = await fetch(`${apiUrl}/api/reviews`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, rating, comment }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not submit your review.");
      setMessage(result.message ?? "Thank you for sharing your review.");
      setFullName(""); setEmail(""); setComment(""); setRating(5);
      await loadReviews();
    } catch (submitError) {
      setError(true);
      setMessage(submitError instanceof Error ? submitError.message : "Unable to submit your review.");
    } finally { setBusy(false); }
  }

  return (
    <section className="reviews-section page-section" id="reviews">
      <div className="section-topline"><span>04. GUEST RATINGS & VERIFIED REVIEWS</span><span className="topline-rule" /></div>
      <div className="section-title-row review-title">
        <h2>Reflections from guests<br className="wide-break" /> who stayed with us</h2>
        <p className="reviews-empty-note">Reviews are available to guests after staff records their check-out.</p>
      </div>
      <div className="review-card">
        <div className="review-score">
          <div><strong>{data.average?.toFixed(1) ?? "—"}</strong><span>/ 5.0</span></div>
          <div className="empty-stars" aria-label={data.average ? `${data.average} out of 5 stars` : "No ratings yet"}>{[1, 2, 3, 4, 5].map((value) => <UiIcon key={value} name="star" filled={value <= Math.round(data.average ?? 0)} />)}</div>
          <p>Based on {data.count} verified guest {data.count === 1 ? "review" : "reviews"}</p>
        </div>
        <div className="guest-review-list">
          {data.reviews.length === 0 ? <p className="reviews-empty-note">No guest reviews have been published yet.</p> : data.reviews.map((review, index) => (
            <article className="guest-review" key={`${review.fullName}-${review.createdAt}-${index}`}>
              <div><strong>{review.fullName}</strong><span className="guest-review-stars">{[1, 2, 3, 4, 5].map((value) => <UiIcon key={value} name="star" filled={value <= review.rating} />)}</span></div>
              <p>{review.comment}</p>
            </article>
          ))}
        </div>
      </div>
      <form className="guest-review-form" onSubmit={submitReview}>
        <div><p className="mini-label">SHARE YOUR STAY</p><h3>Leave a guest review</h3><p>Use the same name and email as your completed booking.</p></div>
        <label className="form-label">Your name<input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
        <label className="form-label">Booking email<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <fieldset className="guest-review-rating"><legend>Your rating</legend><div>{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" className={value <= rating ? "selected" : ""} onClick={() => setRating(value)} aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value}><UiIcon name="star" filled={value <= rating} /></button>)}</div></fieldset>
        <label className="form-label guest-review-comment">Your review<textarea required minLength={8} maxLength={2000} rows={4} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Tell us about your stay" /></label>
        <button className="button-forest guest-review-submit" type="submit" disabled={busy}>{busy ? "Sending review…" : "Submit review"}</button>
        {message && <p className={`guest-review-message ${error ? "error-feedback" : "success-feedback"}`} role="status">{message}</p>}
      </form>
    </section>
  );
}
