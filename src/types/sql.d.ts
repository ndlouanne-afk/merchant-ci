declare module "sql.js" {
  export interface SqlJsStatic {
    Database: new (data?: Uint8Array) => SqlJsDatabase;
  }
  export interface SqlJsDatabase {
    run(sql: string, params?: any): SqlJsDatabase;
    exec(sql: string, params?: any): { columns: string[]; values: any[][] }[];
    each(sql: string, callback: (row: any) => void, done: () => void): void;
    prepare(sql: string, params?: any): Statement;
    export(): Uint8Array;
    close(): void;
  }
  export interface Statement {
    run(params?: any): { changes: number };
    get(params?: any): any;
    all(params?: any): any[];
    free(): void;
  }
  export default function initSqlJs(config?: { locateFile?: (file: string) => string }): Promise<SqlJsStatic>;
}
