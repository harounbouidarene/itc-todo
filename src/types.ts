// A "type" describes the shape of our data. TypeScript warns us if we forget a field.
export interface Todo {
  id: string;
  title: string;
  done: boolean;
}

// The three tabs above the list.
export type Filter = 'all' | 'active' | 'done';
