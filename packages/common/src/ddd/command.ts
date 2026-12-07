export interface Command<TParams = void, TResult = void> {
  execute(params: TParams): Promise<TResult>;
}
