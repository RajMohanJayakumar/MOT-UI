/**
 * Sentiment Analysis Utility
 * Simple keyword-based sentiment detection for reviews
 */

export type SentimentType = 'positive' | 'neutral' | 'negative';

export interface SentimentResult {
  sentiment: SentimentType;
  score: number; // -1 to 1 (negative to positive)
  confidence: number; // 0 to 1
}

// Positive keywords
const positiveKeywords = [
  'excellent', 'amazing', 'wonderful', 'fantastic', 'great', 'awesome', 'perfect',
  'love', 'loved', 'best', 'outstanding', 'superb', 'brilliant', 'exceptional',
  'delicious', 'tasty', 'fresh', 'quality', 'recommend', 'recommended',
  'friendly', 'helpful', 'professional', 'clean', 'beautiful', 'nice',
  'good', 'better', 'impressed', 'satisfied', 'happy', 'pleased',
  'fast', 'quick', 'efficient', 'reliable', 'worth', 'value',
  'comfortable', 'cozy', 'welcoming', 'attentive', 'courteous',
];

// Negative keywords
const negativeKeywords = [
  'terrible', 'awful', 'horrible', 'worst', 'bad', 'poor', 'disappointing',
  'disappointed', 'hate', 'hated', 'disgusting', 'nasty', 'gross',
  'rude', 'unprofessional', 'dirty', 'filthy', 'unclean', 'messy',
  'slow', 'late', 'delayed', 'waiting', 'wait', 'long',
  'cold', 'stale', 'overcooked', 'undercooked', 'burnt', 'raw',
  'expensive', 'overpriced', 'waste', 'wasted', 'never', 'avoid',
  'complaint', 'complain', 'refund', 'money back', 'dissatisfied',
  'unhappy', 'upset', 'angry', 'frustrated', 'annoyed',
];

// Intensifiers (multiply sentiment score)
const intensifiers = [
  'very', 'extremely', 'absolutely', 'totally', 'completely',
  'really', 'so', 'quite', 'highly', 'incredibly',
];

// Negations (flip sentiment)
const negations = [
  'not', 'no', 'never', 'neither', 'nobody', 'nothing',
  'nowhere', 'hardly', 'barely', 'scarcely',
];

/**
 * Analyze sentiment of a text
 */
export function analyzeSentiment(text: string): SentimentResult {
  if (!text || text.trim().length === 0) {
    return {
      sentiment: 'neutral',
      score: 0,
      confidence: 0,
    };
  }

  const lowerText = text.toLowerCase();
  const words = lowerText.split(/\s+/);
  
  let positiveScore = 0;
  let negativeScore = 0;
  let totalMatches = 0;

  for (let i = 0; i < words.length; i++) {
    const word = words[i].replace(/[^\w]/g, ''); // Remove punctuation
    
    // Check for intensifiers before the word
    const hasIntensifier = i > 0 && intensifiers.includes(words[i - 1]);
    const multiplier = hasIntensifier ? 1.5 : 1;

    // Check for negations before the word
    const hasNegation = i > 0 && negations.includes(words[i - 1]);

    // Check positive keywords
    if (positiveKeywords.includes(word)) {
      if (hasNegation) {
        negativeScore += 1 * multiplier;
      } else {
        positiveScore += 1 * multiplier;
      }
      totalMatches++;
    }

    // Check negative keywords
    if (negativeKeywords.includes(word)) {
      if (hasNegation) {
        positiveScore += 1 * multiplier;
      } else {
        negativeScore += 1 * multiplier;
      }
      totalMatches++;
    }
  }

  // Calculate final score (-1 to 1)
  const totalScore = positiveScore + negativeScore;
  const score = totalScore === 0 ? 0 : (positiveScore - negativeScore) / totalScore;

  // Calculate confidence based on number of matches
  const confidence = Math.min(totalMatches / 5, 1); // Max confidence at 5+ matches

  // Determine sentiment category
  let sentiment: SentimentType;
  if (score > 0.2) {
    sentiment = 'positive';
  } else if (score < -0.2) {
    sentiment = 'negative';
  } else {
    sentiment = 'neutral';
  }

  return {
    sentiment,
    score,
    confidence,
  };
}

/**
 * Get sentiment emoji
 */
export function getSentimentEmoji(sentiment: SentimentType): string {
  switch (sentiment) {
    case 'positive':
      return '😊';
    case 'negative':
      return '😞';
    case 'neutral':
      return '😐';
  }
}

/**
 * Get sentiment color
 */
export function getSentimentColor(sentiment: SentimentType): string {
  switch (sentiment) {
    case 'positive':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'negative':
      return 'text-red-600 bg-red-50 border-red-200';
    case 'neutral':
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

/**
 * Get sentiment label
 */
export function getSentimentLabel(sentiment: SentimentType): string {
  switch (sentiment) {
    case 'positive':
      return 'Positive';
    case 'negative':
      return 'Negative';
    case 'neutral':
      return 'Neutral';
  }
}

/**
 * Analyze multiple reviews and get aggregate sentiment
 */
export function analyzeReviewsSentiment(reviews: Array<{ comment: string; title?: string }>): {
  positive: number;
  neutral: number;
  negative: number;
  averageScore: number;
} {
  const results = reviews.map(review => {
    const text = `${review.title || ''} ${review.comment}`;
    return analyzeSentiment(text);
  });

  const positive = results.filter(r => r.sentiment === 'positive').length;
  const neutral = results.filter(r => r.sentiment === 'neutral').length;
  const negative = results.filter(r => r.sentiment === 'negative').length;
  const averageScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;

  return {
    positive,
    neutral,
    negative,
    averageScore,
  };
}

