import { topics } from './concept-card';

const activities = [
  {
    "question": "How does Binary Search reduce the search range?",
    "options": [
      "Check every element in order",
      "Compare the middle element and discard an impossible half",
      "Always check the last element"
    ],
    "correct": 1,
    "explanation": "The middle comparison uses sorted order to eliminate approximately half of the remaining range.",
    "visuals": [
      {
        "label": "Entire search range",
        "detail": "Start with the full sorted range."
      },
      {
        "label": "Compare middle",
        "detail": "Compare the target with the middle element."
      },
      {
        "label": "Keep one half",
        "detail": "Sorted order shows which half can be discarded."
      }
    ]
  },
  {
    "question": "What must be true before using the algorithm in this card?",
    "options": [
      "The array is sorted in ascending order",
      "The target must be the largest value",
      "The array must contain an even number of elements"
    ],
    "correct": 0,
    "explanation": "Ascending order lets a comparison tell us which half cannot contain the target. The card assumes distinct elements.",
    "visuals": [
      {
        "label": "Ascending order",
        "detail": "Binary Search uses ascending order to narrow the range."
      },
      {
        "label": "Smaller values",
        "detail": "Positions to the left contain smaller values."
      },
      {
        "label": "Larger values",
        "detail": "Positions to the right contain larger values."
      }
    ]
  },
  {
    "question": "Which index represents the first element?",
    "options": [
      "1",
      "The length of the array",
      "0"
    ],
    "correct": 2,
    "explanation": "Zero-based indexing starts at 0. The last valid index is the length minus one.",
    "visuals": [
      {
        "label": "First index = 0",
        "detail": "The first position is numbered zero."
      },
      {
        "label": "Next index = 1",
        "detail": "The next position is numbered one."
      },
      {
        "label": "Last index = length − 1",
        "detail": "Subtract one from the length to get the last valid index."
      }
    ]
  },
  {
    "question": "What do low and high represent?",
    "options": [
      "The smallest and largest values",
      "The boundaries of the current search range",
      "The number of comparisons"
    ],
    "correct": 1,
    "explanation": "Low and high are indices, not element values. Initially they mark the first and last valid indices.",
    "visuals": [
      {
        "label": "low",
        "detail": "Low points to the first candidate still in range."
      },
      {
        "label": "Current search range",
        "detail": "Only positions within the current boundaries remain candidates."
      },
      {
        "label": "high",
        "detail": "High points to the last candidate still in range."
      }
    ]
  },
  {
    "question": "How is the middle index calculated?",
    "options": [
      "floor((low + high) / 2)",
      "low + high",
      "floor((high − low) / 2)"
    ],
    "correct": 0,
    "explanation": "Take the floor of the average of the current boundary indices. Then compare the value at that index with the target.",
    "visuals": [
      {
        "label": "low + high",
        "detail": "Add the current boundary indices."
      },
      {
        "label": "÷ 2",
        "detail": "Divide their sum by two."
      },
      {
        "label": "floor → mid",
        "detail": "Round down to a whole index."
      }
    ]
  },
  {
    "question": "If the middle value is greater than the target, which half remains?",
    "options": [
      "Right half",
      "Both halves",
      "Left half"
    ],
    "correct": 2,
    "explanation": "In ascending order, values to the right cannot contain a smaller target. Keep the left half.",
    "visuals": [
      {
        "label": "Target smaller → left",
        "detail": "When the target is smaller than the middle value, keep the left half."
      },
      {
        "label": "Compare middle",
        "detail": "The comparison tells you which half is still possible."
      },
      {
        "label": "Target larger → right",
        "detail": "When the target is larger than the middle value, keep the right half."
      }
    ]
  },
  {
    "question": "When the middle value is smaller than the target, how does the lower boundary change?",
    "options": [
      "low = mid",
      "low = mid + 1",
      "low = mid − 1"
    ],
    "correct": 1,
    "explanation": "The middle has already been inspected. Moving one index beyond it keeps the right half and excludes that inspected element.",
    "visuals": [
      {
        "label": "Keep right: low = mid + 1",
        "detail": "Move low past the middle when keeping the right half."
      },
      {
        "label": "Exclude inspected mid",
        "detail": "An inspected nonmatching midpoint leaves the search range."
      },
      {
        "label": "Keep left: high = mid − 1",
        "detail": "Move high before the middle when keeping the left half."
      }
    ]
  },
  {
    "question": "When can Binary Search conclude that the target is absent?",
    "options": [
      "When low > high",
      "When low = high",
      "After the first comparison"
    ],
    "correct": 0,
    "explanation": "An invalid range means there are no candidates left. A range with equal boundaries still contains one candidate.",
    "visuals": [
      {
        "label": "low ≤ high → continue",
        "detail": "A valid range still contains at least one candidate."
      },
      {
        "label": "Match → found",
        "detail": "A match ends the search immediately."
      },
      {
        "label": "low > high → absent",
        "detail": "Crossed boundaries mean there are no candidates left."
      }
    ]
  },
  {
    "question": "What is the time complexity stated in the card?",
    "options": [
      "O(n)",
      "O(1)",
      "O(log n)"
    ],
    "correct": 2,
    "explanation": "Each iteration eliminates approximately half of the remaining range, giving logarithmic time complexity.",
    "visuals": [
      {
        "label": "Whole range",
        "detail": "Begin with the current candidate range."
      },
      {
        "label": "Half the range",
        "detail": "A comparison removes about half of it."
      },
      {
        "label": "Half again",
        "detail": "Repeated halving gives logarithmic time."
      }
    ]
  },
  {
    "question": "What auxiliary space does the iterative approach require?",
    "options": [
      "O(1)",
      "O(n)",
      "O(log n)"
    ],
    "correct": 0,
    "explanation": "The iterative approach needs only a fixed number of boundary and midpoint variables, so auxiliary space stays constant.",
    "visuals": [
      {
        "label": "low",
        "detail": "Low stores one boundary index."
      },
      {
        "label": "high",
        "detail": "High stores the other boundary index."
      },
      {
        "label": "mid",
        "detail": "The midpoint is one more index. The number of variables stays constant."
      }
    ]
  }
] as const;

export const lessons = topics.map(([title, description], index) => ({ title, description, ...activities[index] }));

export type Selections = Partial<Record<number, number>>;

export function isCorrect(topic: number, choice: number | undefined) {
  return choice !== undefined && lessons[topic]?.correct === choice;
}

export function checkedCount(selections: Selections) {
  return lessons.filter((_, index) => isCorrect(index, selections[index])).length;
}
