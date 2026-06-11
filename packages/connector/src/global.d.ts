// Type declarations for deps lacking @types packages
declare module "node-machine-id" {
  export function machineIdSync(options?: { original?: boolean }): string;
}
