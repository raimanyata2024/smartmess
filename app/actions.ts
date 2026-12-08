/**
 * Server actions, grouped by who uses them. Components import from here; each module under
 * app/_actions is its own "use server" boundary.
 */
export { loginAction, demoLoginAction, registerAction, logoutAction } from "./_actions/auth";
export {
  getPassTokenAction,
  setMealAction,
  leaveAction,
  topUpAction,
  buyPlanAction,
  switchToPaygAction,
  rateMealAction,
  complaintAction,
  bookGuestAction,
  cancelGuestAction,
  disputeAction,
} from "./_actions/student";
export { markNotificationsReadAction, updateProfileAction, changePasswordAction, rotateQrSecretAction } from "./_actions/account";
export {
  scanAction,
  updateComplaintAction,
  setMenuAction,
  addDishAction,
  setDishImageAction,
  uploadPhotoAction,
  foodRecordAction,
  stockAction,
  addInventoryItemAction,
  expenseAction,
  settingsAction,
  broadcastAction,
  weeklyReportAction,
  resetDemoAction,
  whoAmI,
} from "./_actions/admin";
