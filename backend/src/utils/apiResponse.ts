export class APIResponse<T> {
  constructor(
    public statusCode: number,
    public data: T,
    public message: string,
  ) {}
}
