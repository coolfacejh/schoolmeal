export interface School {
  officeCode: string;
  officeName: string;
  schoolCode: string;
  schoolName: string;
  address: string;
  schoolKind: string;
}

export interface Meal {
  mealCode: string; // "1": breakfast, "2": lunch, "3": dinner
  mealName: string;
  date: string; // YYYYMMDD
  menuRaw: string;
  menuItems: string[];
  calories: string;
  nutrition: string[];
}

export interface MealReview {
  reviewText: string;
  loading: boolean;
  error?: string;
}

export interface MealReviewsState {
  [mealCode: string]: MealReview;
}
