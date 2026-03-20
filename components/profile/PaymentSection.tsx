import { useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { couponService } from "../../service/couponService";
import { isProfileCompleteForPayment } from "../../utils/profileCompletion";

interface Props {
  onPayment: (data: { amount: number; couponId?: number }) => void;
  categories?: string[];
  social?: Record<string, string>;
}

const ORIGINAL_PRICE = 499;

export default function PaymentSection({ onPayment, categories = [], social = {} }: Props) {
  const { user } = useAuth();
  const [coupon, setCoupon]           = useState<any>(null);
  const [couponCode, setCouponCode]   = useState("");
  const [loadingCoupon, setLoadingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  if (!user) return null;

  const { canPay, hasProfileImage, hasCategory, hasSocialLink, isPaid } =
    isProfileCompleteForPayment({ user, categories, social });

  const finalAmount = coupon ? Math.max(ORIGINAL_PRICE - coupon.discount_value, 0) : ORIGINAL_PRICE;

  const applyCoupon = async () => {
    if (!couponCode.trim()) { setCouponError("Enter coupon code"); return; }
    try {
      setLoadingCoupon(true); setCouponError(""); setCouponSuccess("");
      const res = await couponService.verifyCoupon(couponCode.trim());
      setCoupon(res);
      setCouponSuccess(`Coupon applied! Saved ₹${res.discount_value}`);
    } catch (err: any) {
      setCoupon(null);
      setCouponError(err.message || "Invalid coupon");
    } finally {
      setLoadingCoupon(false);
    }
  };

  return (
    <View style={s.card}>
      {isPaid ? (
        /* ── Already paid ── */
        <View style={s.paidWrapper}>
          <Text style={s.paidIcon}>✅</Text>
          <Text style={s.paidTitle}>Payment Completed</Text>
          <Text style={s.paidSub}>Your profile setup is fully complete</Text>
        </View>
      ) : (
        <>
          <Text style={s.title}>Complete Payment</Text>
          <Text style={s.refund}>No shortlist? No worries — 100% refund.</Text>

          {/* Coupon */}
          <Text style={s.couponLabel}>Have a coupon?</Text>
          <View style={s.couponRow}>
            <TextInput
              style={s.couponInput}
              value={couponCode}
              onChangeText={v => setCouponCode(v.toUpperCase())}
              placeholder="Enter coupon code"
              placeholderTextColor="#6b7280"
              autoCapitalize="characters"
              editable={!coupon}
            />
            <TouchableOpacity
              onPress={applyCoupon}
              disabled={loadingCoupon || !!coupon}
              style={[s.applyBtn, (loadingCoupon || !!coupon) && s.disabled]}
              activeOpacity={0.85}
            >
              {loadingCoupon
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.applyBtnText}>Apply</Text>}
            </TouchableOpacity>
          </View>
          {couponError   ? <Text style={s.couponError}>{couponError}</Text>   : null}
          {couponSuccess ? <Text style={s.couponSuccess}>{couponSuccess}</Text> : null}

          {/* Price */}
          {coupon ? (
            <View style={s.priceBoxGreen}>
              <View>
                <Text style={s.strikethrough}>₹{ORIGINAL_PRICE}</Text>
                <Text style={s.finalPrice}>Pay Only ₹{finalAmount}</Text>
              </View>
              <Text style={s.savedText}>Saved ₹{coupon.discount_value}</Text>
            </View>
          ) : (
            <View style={s.priceBox}>
              <Text style={s.priceLabel}>Amount</Text>
              <Text style={s.priceValue}>₹{ORIGINAL_PRICE}</Text>
            </View>
          )}

          {/* Step warnings */}
          {!canPay && (
            <View style={s.warningBox}>
              <Text style={s.warningTitle}>⚠️  Complete below steps:</Text>
              <StepRow done={hasProfileImage} label="Upload profile image" />
              <StepRow done={hasCategory}     label="Select at least one category" />
              <StepRow done={hasSocialLink}   label="Add one social media link" />
            </View>
          )}

          {/* Important notice */}
          <View style={s.noticeBox}>
            <Text style={s.noticeTitle}>⚠️  Important Notice</Text>
            <Text style={s.noticeText}>
              Do not refresh or close this page during payment. Refreshing may deduct money but still show unpaid.
            </Text>
          </View>

          {/* Pay button */}
          <TouchableOpacity
            onPress={() => onPayment({ amount: finalAmount, ...(coupon && { couponId: coupon.id }) })}
            disabled={!canPay}
            style={[s.payBtn, !canPay && s.payBtnDisabled]}
            activeOpacity={0.85}
          >
            <Text style={[s.payBtnText, !canPay && s.payBtnTextDisabled]}>Pay Now</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

function StepRow({ done, label }: { done: boolean; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
      <Text style={{ color: done ? "#34d399" : "#f87171", fontSize: 14 }}>{done ? "✓" : "✕"}</Text>
      <Text style={{ color: "#fdba74", fontSize: 13 }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#0f172a", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", padding: 20, flex: 1 },
  title: { color: "#fff", fontSize: 18, fontWeight: "800", marginBottom: 4 },
  refund: { color: "#34d399", fontSize: 12, marginBottom: 16 },
  paidWrapper: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  paidIcon: { fontSize: 48 },
  paidTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  paidSub: { color: "#9ca3af", fontSize: 13 },
  couponLabel: { color: "#d1d5db", fontSize: 13, marginBottom: 8 },
  couponRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  couponInput: { flex: 1, backgroundColor: "#000", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, color: "#fff", fontSize: 14 },
  applyBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
  applyBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  couponError:   { color: "#f87171", fontSize: 12, marginBottom: 8 },
  couponSuccess: { color: "#34d399", fontSize: 12, marginBottom: 8 },
  priceBoxGreen: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(52,211,153,0.1)", borderWidth: 1, borderColor: "rgba(52,211,153,0.3)", borderRadius: 12, padding: 12, marginBottom: 16 },
  strikethrough: { color: "#9ca3af", fontSize: 13, textDecorationLine: "line-through" },
  finalPrice: { color: "#34d399", fontWeight: "700", fontSize: 16 },
  savedText: { color: "#34d399", fontSize: 12, fontWeight: "600" },
  priceBox: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 12, padding: 14, marginBottom: 16 },
  priceLabel: { color: "#9ca3af", fontSize: 14 },
  priceValue: { color: "#fff", fontWeight: "700", fontSize: 15 },
  warningBox: { backgroundColor: "rgba(249,115,22,0.1)", borderWidth: 1, borderColor: "rgba(249,115,22,0.3)", borderRadius: 12, padding: 14, marginBottom: 14 },
  warningTitle: { color: "#fdba74", fontWeight: "700", fontSize: 13, marginBottom: 4 },
  noticeBox: { backgroundColor: "rgba(239,68,68,0.05)", borderWidth: 1, borderColor: "rgba(239,68,68,0.2)", borderRadius: 12, padding: 14, marginBottom: 16 },
  noticeTitle: { color: "#fca5a5", fontWeight: "700", fontSize: 13, marginBottom: 6 },
  noticeText: { color: "#fca5a5", fontSize: 12, lineHeight: 18 },
  payBtn: { backgroundColor: "#f97316", borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  payBtnDisabled: { backgroundColor: "rgba(255,255,255,0.08)" },
  payBtnText: { color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 0.5 },
  payBtnTextDisabled: { color: "#6b7280" },
  disabled: { opacity: 0.5 },
});