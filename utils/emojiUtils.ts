export const getEmojiForTitle = (title: string): string => {
  const lowerTitle = title.toLowerCase();
  
  const mappings: Record<string, string[]> = {
    '💧': ['water', 'drink', 'hydrate'],
    '🏋️': ['gym', 'workout', 'train', 'exercise', 'lift'],
    '💊': ['pill', 'meds', 'medicine', 'vitamin', 'supplement'],
    '🥗': ['eat', 'food', 'meal', 'lunch', 'dinner', 'breakfast', 'diet'],
    '🍎': ['fruit', 'healthy'],
    '📚': ['read', 'study', 'book', 'learn'],
    '💻': ['work', 'code', 'project', 'programming'],
    '🧘': ['meditate', 'yoga', 'stretch', 'mindful', 'zen'],
    '🚶': ['walk', 'step', 'outside'],
    '🏃': ['run', 'jog', 'cardio'],
    '🚲': ['bike', 'cycle'],
    '🧹': ['clean', 'tidy', 'wash', 'laundry', 'chore'],
    '🛒': ['shop', 'grocery', 'buy'],
    '💰': ['bill', 'pay', 'money', 'rent', 'tax'],
    '📞': ['call', 'phone', 'contact'],
    '✉️': ['email', 'mail', 'send'],
    '💤': ['sleep', 'nap', 'bed'],
    '🌱': ['plant', 'water', 'garden'],
    '🐶': ['dog', 'pet', 'walk'],
    '🐱': ['cat', 'feed'],
    '🎹': ['music', 'piano', 'practice', 'guitar'],
    '✍️': ['write', 'journal', 'diary'],
    '🦷': ['brush', 'teeth', 'floss'],
    '🚿': ['shower', 'bath', 'groom'],
  };

  for (const [emoji, keywords] of Object.entries(mappings)) {
    if (keywords.some(keyword => lowerTitle.includes(keyword))) {
      return emoji;
    }
  }

  // Default emoji if no match
  return '🔔';
};
