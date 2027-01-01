/**
 * Check whether the identifier limit counts UTF-8 bytes or characters (32 two-byte characters).
 */
entity ![éééééééééééééééééééééééééééééééé] { key id : Integer; }
