export const values = [3, 8, 12, 17, 23, 31, 38, 42, 56];
export const target = 31;

export const topics = [
  [
    "Binary Search Basics",
    "Binary Search finds a target in a sorted collection by repeatedly dividing the search range into two halves."
  ],
  [
    "Sorted Arrays",
    "The input must be sorted in ascending order. Each comparison lets you discard approximately half the remaining range."
  ],
  [
    "Zero-Based Indexing",
    "Array indices start from zero. The first index is 0 and the last index is the length minus one."
  ],
  [
    "Low & High",
    "Initialize low to the first index and high to the last index. These mark the current search range."
  ],
  [
    "Middle Index",
    "Calculate mid = floor((low + high) / 2). Compare the element at mid with the target."
  ],
  [
    "Left vs Right",
    "If the middle element is smaller than the target, search the right half. If it is larger, search the left half."
  ],
  [
    "Boundary Updates",
    "When the middle value is smaller, set low = mid + 1. When it is larger, set high = mid − 1."
  ],
  [
    "Termination",
    "Repeat while low ≤ high. Stop if the middle element equals the target; if low > high, the target is absent."
  ],
  [
    "Time Complexity",
    "Binary Search takes O(log n) time because each iteration eliminates approximately half the remaining search range."
  ],
  [
    "Space Complexity",
    "The iterative approach requires O(1) auxiliary space."
  ]
] as const;

export const trace = [
  { low: 0, high: 8, mid: 4, value: 23, decision: 'low = 5', explanation: '23 is smaller than 31. Keep the right half: low becomes 5.' },
  { low: 5, high: 8, mid: 6, value: 38, decision: 'high = 5', explanation: '38 is greater than 31. Keep the left half: high becomes 5.' },
  { low: 5, high: 5, mid: 5, value: 31, decision: 'Found', explanation: '31 equals the target. Found at index 5 after three inspections.' },
] as const;

export const quick = {
  'I don’t know': 'I don’t know how to start.',
  'I’m stuck': 'I’m stuck.',
  'Check my reasoning': 'Can you check my reasoning?',
};
