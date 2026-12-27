export type Store<Value> = {
  read(): Value;
  write(value: Value): void;
  subscribe(listener: () => void): () => void;
};
