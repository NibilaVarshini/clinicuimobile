import { ROUTES } from '../../navigation/routes';

/** Always show back on Admin quick-module screens; fall back to Home tab. */
export function adminModuleBackProps(navigation) {
  return {
    back: true,
    onBack: () => {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.getParent()?.navigate(ROUTES.TAB_DASHBOARD);
    },
  };
}
