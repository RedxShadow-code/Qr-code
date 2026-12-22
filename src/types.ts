export interface Commit {
  id: string;
  timestamp: string;
  message: string;
  content: string;
}

export interface MarkdownFile {
  id: string;
  name: string;
  metaDescription?: string;
  content: string;
  history: Commit[];
}
