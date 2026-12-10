declare namespace App {
  interface Locals {
    /** Set by middleware on /work/* once the session cookie verifies. */
    session?: import('./lib/session').Session;
  }
}
