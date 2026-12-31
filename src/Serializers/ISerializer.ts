export interface ISerializer<T> {
    serialize(data: T): string;
}
