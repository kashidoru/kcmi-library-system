### Mobile Frontend Integration: User Recommendations API

#### Endpoint

- GET `/api/mobile/users/[id]/recommendations`

#### Purpose

- Recommend books to a user based on recent borrowing patterns (category, shelf prefix, shelf location, author). Not AI; rule-based.

#### Request

- Path params:
  - `id` (string) – User ID
- No query params required

#### Response

```json
{
  "success": true,
  "data": {
    "preferences": {
      "topCategories": ["Fiction", "Science"],
      "topShelfPrefixes": ["Fi", "Sc"],
      "topShelfLocations": ["Fi A1", "Sc B2"],
      "topAuthors": ["John Doe", "Jane Smith"]
    },
    "recommendations": [
      {
        "id": "bk_123",
        "title": "Sample Book",
        "author": "Author Name",
        "category": "Fiction",
        "ddcClassification": "813.54",
        "shelfLocation": "Fi A1",
        "shelfLocationPrefix": "Fi",
        "availableCopies": 3,
        "totalCopies": 5,
        "isbn": "9781234567890",
        "dateAdded": "2024-07-20T10:00:00.000Z"
      }
    ]
  }
}
```

#### Client Usage (React/TS)

```ts
type RecommendationsResponse = {
  preferences: {
    topCategories: string[];
    topShelfPrefixes: string[];
    topShelfLocations: string[];
    topAuthors: string[];
  };
  recommendations: Array<{
    id: string;
    title: string;
    author: string;
    category: string | null;
    ddcClassification: string | null;
    shelfLocation: string | null;
    shelfLocationPrefix: string | null;
    availableCopies: number;
    totalCopies: number;
    isbn: string | null;
    dateAdded: string;
  }>;
};

export async function fetchUserRecommendations(
  userId: string
): Promise<RecommendationsResponse> {
  const res = await fetch(`/api/mobile/users/${userId}/recommendations`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load recommendations");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Unknown error");
  return json.data as RecommendationsResponse;
}
```

#### UI Suggestions

- Header: "Recommended for You"
- Show chips from `preferences` (categories/authors/shelf prefixes/locations)
- For each recommendation:
  - Title, author
  - Category chip
  - Availability badge: `availableCopies > 0 ? "Available" : "Unavailable"`
  - Shelf location text
  - Optional CTA: Borrow / Request

#### Empty/Fallback State

- If list is empty, show: "No personalized suggestions yet. Here are some recent additions."

#### Notes

- Excludes books the user is currently borrowing
- Prioritizes available books; falls back to recent additions
- Prefer `cache: "no-store"` to reflect current availability
