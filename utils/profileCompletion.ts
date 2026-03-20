interface User {
  profile_image?: string;
  is_payment?: number | string;
}

interface ProfileCompletionParams {
  user?: User | null;
  categories?: string[];
  social?: {
    insta_url?: string;
    fb_url?: string;
    youtube_url?: string;
  };
}

interface ProfileCompletionResult {
  completedSteps: number;
  totalSteps: number;
  canPay: boolean;
  hasProfileImage: boolean;
  hasCategory: boolean;
  hasSocialLink: boolean;
  isPaid: boolean;
}

export const isProfileCompleteForPayment = ({
  user,
  categories = [],
  social = {},
}: ProfileCompletionParams): ProfileCompletionResult => {
  const hasProfileImage =
    typeof user?.profile_image === "string" &&
    user.profile_image.trim().length > 0;

  const hasCategory = categories.length > 0;

  const hasSocialLink = !!(
    (social?.insta_url || "").trim() ||
    (social?.fb_url || "").trim() ||
    (social?.youtube_url || "").trim()
  );

  const isPaid = Number(user?.is_payment) === 1;

  const completedSteps =
    (hasProfileImage ? 1 : 0) +
    (hasCategory ? 1 : 0) +
    (hasSocialLink ? 1 : 0) +
    (isPaid ? 1 : 0);

  return {
    completedSteps,
    totalSteps: 4,
    canPay: hasProfileImage && hasCategory && hasSocialLink,
    hasProfileImage,
    hasCategory,
    hasSocialLink,
    isPaid,
  };
};
