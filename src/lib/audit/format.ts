/** Turns stored audit actions such as STAFF_INVITED into "Staff invited". */
export function describeAuditAction(action: string) {
  const words = action.toLowerCase().split("_").filter(Boolean).join(" ");
  return words ? words[0]!.toUpperCase() + words.slice(1) : action;
}

/** Turns entity types such as school_staff_membership into "School staff membership". */
export function describeEntityType(entityType: string) {
  return describeAuditAction(entityType);
}

export function auditTone(action: string): "danger" | "success" | "neutral" {
  if (
    /(SUSPEND|CANCEL|DELETE|REVOK|REJECT|FAIL|LOCK|WITHDRAW|RETURN)/.test(
      action,
    )
  )
    return "danger";
  if (/(APPROV|PUBLISH|CREATE|INVITE|ACTIVAT|GENERAT)/.test(action))
    return "success";
  return "neutral";
}
