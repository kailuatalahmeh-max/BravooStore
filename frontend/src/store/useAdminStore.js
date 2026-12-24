import { create } from "zustand";
import axiosAdmin from "../utils/axiosAdmin";
import toast from "react-hot-toast";
import i18n from "../i18n";
import { confirmDialog } from "./useConfirmStore";
import { formatPrice } from "../utils/formatPrice";
import { usePublicSettingsStore } from "./usePublicSettingsStore";
import { CURRENCIES } from "../utils/constants";
const apiUrl = import.meta.env.VITE_API_URL;

// With variants the server works out the price and stock from them,
// so only options + variants are sent. Without: the price and quantity
// (and options/variants only when given, e.g. [] + [] to remove them).
function itemPriceAndVariants(values, variantData) {
  if (variantData?.variants?.length) return variantData;
  return {
    itemPrice: Number(values.itemPrice),
    itemQuantity: Number(values.itemQuantity),
    ...(variantData && variantData),
  };
}

export const useAdminStore = create((set, get) => ({
  adminsData: [],
  ordersData: [],
  analyticsData: null,
  analyticsLoading: false,
  // Views, orders, units sold and conversion per product (super_admin)
  productStats: null,
  productStatsLoading: false,
  // إعدادات المتجر (super_admin فقط):
  // { storeName, currency, whatsappNumber, contactHours, shippingFeePerPackage, updatedAt, updatedBy }
  storeSettings: null,
  storeSettingsLoading: false,

  // GET /api/store-settings
  getStoreSettings: () => {
    set({ storeSettingsLoading: true });
    return axiosAdmin
      .get(`${apiUrl}/api/store-settings`)
      .then((response) => {
        set({ storeSettings: response.data?.data || null });
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || i18n.t("common.fetchFailed"));
      })
      .finally(() => {
        set({ storeSettingsLoading: false });
      });
  },

  // PUT /api/store-settings بعد نافذة التأكيد
  // يرجع true إذا تم الحفظ
  saveStoreWhatsApp: async (whatsappNumber) => {
    let saved = false;
    await confirmDialog({
      title: i18n.t("storeSettings.confirmTitle"),
      message: i18n.t("storeSettings.confirmMessage", { number: whatsappNumber }),
      confirmText: i18n.t("storeSettings.save"),
      variant: "primary",
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            whatsappNumber,
          });
          set({ storeSettings: response.data?.data || null });
          toast.success(response.data?.message || i18n.t("storeSettings.saved"));
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // PUT /api/store-settings { storeName } after the confirm dialog.
  // Returns true when it was saved
  saveStoreName: async (storeName) => {
    let saved = false;
    await confirmDialog({
      title: i18n.t("storeSettings.confirmNameTitle"),
      message: i18n.t("storeSettings.confirmNameMessage", { name: storeName }),
      confirmText: i18n.t("storeSettings.saveName"),
      variant: "primary",
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            storeName,
          });
          const data = response.data?.data || null;
          set({ storeSettings: data });
          // The home page and the browser tab change right away
          usePublicSettingsStore.getState().setStoreName(data?.storeName || null);
          toast.success(i18n.t("storeSettings.nameSaved"));
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // PUT /api/store-settings { currency } after the confirm dialog.
  // Returns true when it was saved
  saveCurrency: async (currency) => {
    let saved = false;
    const found = CURRENCIES.find((c) => c.value === currency);
    await confirmDialog({
      title: i18n.t("storeSettings.confirmCurrencyTitle"),
      message: i18n.t("storeSettings.confirmCurrencyMessage", {
        currency: found ? `${found.symbol} ${i18n.t(found.labelKey)}` : currency,
      }),
      confirmText: i18n.t("storeSettings.saveCurrency"),
      variant: "primary",
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            currency,
          });
          const data = response.data?.data || null;
          // Change the sign first, so the page shows the new one at once
          usePublicSettingsStore.getState().setStoreCurrency(data?.currency || currency);
          set({ storeSettings: data });
          toast.success(i18n.t("storeSettings.currencySaved"));
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // PUT /api/store-settings { contactHours } after the confirm dialog.
  // hours: { from, to }, or null to remove them. Returns true when saved
  saveContactHours: async (contactHours) => {
    let saved = false;
    await confirmDialog({
      title: contactHours
        ? i18n.t("storeSettings.confirmHoursTitle")
        : i18n.t("storeSettings.confirmRemoveHoursTitle"),
      message: contactHours
        ? i18n.t("storeSettings.confirmHoursMessage", {
            from: contactHours.from,
            to: contactHours.to,
          })
        : i18n.t("storeSettings.confirmRemoveHoursMessage"),
      confirmText: contactHours
        ? i18n.t("storeSettings.saveHours")
        : i18n.t("storeSettings.removeHours"),
      variant: contactHours ? "primary" : "danger",
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            contactHours,
          });
          const data = response.data?.data || null;
          set({ storeSettings: data });
          usePublicSettingsStore.getState().setContactHours(data?.contactHours || null);
          toast.success(
            contactHours
              ? i18n.t("storeSettings.hoursSaved")
              : i18n.t("storeSettings.hoursRemoved"),
          );
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // PUT /api/store-settings { deliveryArea } بعد نافذة التأكيد
  // deliveryArea: [{ governorate, cities }]. يرجع true إذا تم الحفظ
  saveDeliveryArea: async (deliveryArea) => {
    let saved = false;
    const cities = deliveryArea.reduce((n, zone) => n + zone.cities.length, 0);
    await confirmDialog({
      title: i18n.t("storeSettings.confirmAreaTitle"),
      message: i18n.t("storeSettings.confirmAreaMessage", {
        governorates: deliveryArea
          .map((zone) => i18n.t(`governorates.${zone.governorate}`))
          .join(i18n.t("storeSettings.listSeparator")),
        count: cities,
      }),
      confirmText: i18n.t("storeSettings.saveArea"),
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            deliveryArea,
          });
          const data = response.data?.data || null;
          set({ storeSettings: data });
          if (data?.deliveryArea) {
            usePublicSettingsStore.getState().setDeliveryArea(data.deliveryArea);
          }
          toast.success(i18n.t("storeSettings.areaSaved"));
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // PUT /api/store-settings { shippingFeePerPackage } بعد نافذة التأكيد
  // يرجع true إذا تم الحفظ
  saveShippingFee: async (shippingFeePerPackage) => {
    let saved = false;
    await confirmDialog({
      title: i18n.t("storeSettings.confirmFeeTitle"),
      message: i18n.t("storeSettings.confirmFeeMessage", {
        price: formatPrice(shippingFeePerPackage),
      }),
      confirmText: i18n.t("storeSettings.saveFee"),
      variant: "primary",
      onConfirm: async () => {
        try {
          const response = await axiosAdmin.put(`${apiUrl}/api/store-settings`, {
            shippingFeePerPackage,
          });
          set({ storeSettings: response.data?.data || null });
          toast.success(i18n.t("storeSettings.feeSaved"));
          saved = true;
        } catch (err) {
          toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
        }
      },
    });
    return saved;
  },

  // variantData: { options, variants } or null (a product with one price)
  addItem: ({
    formInputData,
    variantData,
    resetVariants,
    setFormInputData,
    setItemsData,
  }) => {
    const images = (
      Array.isArray(formInputData.images) ? formInputData.images : []
    )
      .map((img) => ({
        imageURL: String(img.imageURL || "").trim(),
      }))
      .filter((img) => img.imageURL.length > 0);

    // نرجع الـ Promise حتى تنتظر نافذة التأكيد انتهاء الطلب
    return axiosAdmin
      .post(`${apiUrl}/api/items`, {
        images: images,
        itemName: formInputData.itemName.trim(),
        itemDescription: String(formInputData.itemDescription ?? "").trim(),
        unitsPerPackage: Number(formInputData.unitsPerPackage),
        ...itemPriceAndVariants(formInputData, variantData),
      })
      .then((response) => {
        toast.success(i18n.t("itemForm.added"), {
          style: { color: "green" },
        });
        const newProductFromServer = response.data?.data;
        setFormInputData({
          images: [{ imageURL: "" }],
          itemName: "",
          itemDescription: "",
          itemPrice: "",
          itemQuantity: "",
          unitsPerPackage: "1",
        });
        resetVariants?.();
        setItemsData((p) => [...p, newProductFromServer]);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message);
      });
  },

  // variantData: { options, variants }, or null = leave them as they are
  editItem: ({ id, itemEditing, variantData, setItemsData, onClose }) => {
    const images = (Array.isArray(itemEditing.images) ? itemEditing.images : [])
      .map((img) => ({
        imageURL: String(img.imageURL || "").trim(),
      }))
      .filter((img) => img.imageURL.length > 0);

    return axiosAdmin
      .put(`${apiUrl}/api/items/${id}`, {
        images: images,
        itemName: itemEditing.itemName.trim(),
        // يُرسل دائماً: "" = مسح الوصف عمداً
        itemDescription: String(itemEditing.itemDescription ?? "").trim(),
        unitsPerPackage: Number(itemEditing.unitsPerPackage),
        ...itemPriceAndVariants(itemEditing, variantData),
      })
      .then((response) => {
        const updatedItem = response.data?.data;
        setItemsData((prev) =>
          prev.map((i) => (i._id === id ? updatedItem : i)),
        );
        toast.success(i18n.t("itemForm.edited"));
        onClose();
      })
      .catch((err) => {
        const errorMessage =
          err.response?.data?.message || i18n.t("itemForm.editFailed");
        toast.error(errorMessage);
      });
  },

  handleDeleteItem: ({ id, setItemsData }) => {
    return confirmDialog({
      title: i18n.t("itemForm.confirmDeleteTitle"),
      message: i18n.t("itemForm.confirmDeleteMessage"),
      confirmText: i18n.t("itemForm.confirmDeleteButton"),
      variant: "danger",
      onConfirm: () =>
        axiosAdmin
          .delete(`${apiUrl}/api/items/${id}`)
          .then(() => {
            // تحديث بالقيمة الأحدث (وليس نسخة قديمة من القائمة)
            setItemsData((prev) => prev.filter((item) => item._id !== id));
            toast.success(i18n.t("itemForm.deleted"), {
              style: { color: "green" },
            });
          })
          .catch((err) => {
            const errorMessage =
              err.response?.data?.message || i18n.t("itemForm.deleteFailed");
            toast.error(errorMessage);
          }),
    });
  },

  getOrdersData: () => {
    axiosAdmin
      .get(`${apiUrl}/api/orders`)
      .then((response) => {
        const data = response.data?.data;
        set({ ordersData: data });
      })
      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.fetchFailed"));
      });
  },

  updateOrderStatus: ({ orderId, status }) => {
    axiosAdmin
      .patch(`${apiUrl}/api/orders/${orderId}`, {
        status: status,
      })
      .then(() => {
        const updatedOrders = get().ordersData.map((order) =>
          order._id === orderId ? { ...order, status: status } : order,
        );

        set({ ordersData: updatedOrders });

        toast.success(i18n.t("adminOrders.statusUpdated"));
      })

      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
      });
  },

  // تأكيد الطلب يدوياً بعد ما الأدمن يشوف رسالة الزبون على واتساب
  confirmOrderManually: (order) => {
    const { code } = order.confirmation;

    return confirmDialog({
      title: i18n.t("adminOrders.confirmTitle"),
      message: i18n.t("adminOrders.confirmMessage", {
        code,
        phone: order.phoneNumber,
      }),
      confirmText: i18n.t("adminOrders.confirmButton"),
      variant: "success",
      onConfirm: () =>
        axiosAdmin
          .post(`${apiUrl}/api/orders/confirm`, {
            code,
            senderPhone: order.phoneNumber,
          })
          .then(() => {
            set((state) => ({
              ordersData: state.ordersData.map((o) =>
                o._id === order._id
                  ? {
                      ...o,
                      confirmation: {
                        ...o.confirmation,
                        status: "confirmed",
                        confirmedAt: new Date().toISOString(),
                        method: "admin",
                      },
                    }
                  : o,
              ),
            }));
            toast.success(i18n.t("adminOrders.confirmed"));
          })
          .catch((err) => {
            const serverErrorMessage = err.response?.data?.message;
            toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
            // ALREADY_CONFIRMED أو EXPIRED: نجيب الحالة الحقيقية من السيرفر
            if ([409, 410].includes(err.response?.status)) {
              get().getOrdersData();
            }
          }),
    });
  },

  createAdminAccount: ({ setFormData, formData, setLoading }) => {
    axiosAdmin
      .post(`${apiUrl}/api/admins`, formData)
      .then((res) => {
        toast.success(res.data.message || i18n.t("createAdmin.created"));
        setFormData({ fullName: "", email: "", password: "", role: "admin" });
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || i18n.t("common.errorGeneric"));
      })
      .finally(() => setLoading(false));
  },
  getAnalyticsData: () => {
    set({ analyticsLoading: true });

    axiosAdmin
      .get(`${apiUrl}/api/dashboard/analytics`)
      .then((response) => {
        const data = response.data?.data;

        set({ analyticsData: data });
      })
      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
      })
      .finally(() => {
        set({ analyticsLoading: false });
      });
  },

  // GET /api/dashboard/product-stats
  getProductStats: () => {
    set({ productStatsLoading: true });
    return axiosAdmin
      .get(`${apiUrl}/api/dashboard/product-stats`)
      .then((response) => {
        set({ productStats: response.data?.data || [] });
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || i18n.t("common.fetchFailed"));
      })
      .finally(() => {
        set({ productStatsLoading: false });
      });
  },

  getAdminsData: () => {
    axiosAdmin
      .get(`${apiUrl}/api/admins`)
      .then((response) => {
        const data = response.data?.data;
        set({ adminsData: data });
      })
      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
      });
  },

  disableAdmin: ({ adminId }) => {
    return axiosAdmin
      .patch(`${apiUrl}/api/admins/${adminId}/disable`)
      .then(() => {
        const updatedAdmins = get().adminsData.map((admin) =>
          admin._id === adminId ? { ...admin, isActive: false } : admin,
        );
        set({ adminsData: updatedAdmins });
        toast.success(i18n.t("adminsPage.disabled"));
      })
      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
      });
  },

  enableAdmin: ({ adminId }) => {
    return axiosAdmin
      .patch(`${apiUrl}/api/admins/${adminId}/enable`)
      .then(() => {
        const updatedAdmins = get().adminsData.map((admin) =>
          admin._id === adminId ? { ...admin, isActive: true } : admin,
        );
        set({ adminsData: updatedAdmins });
        toast.success(i18n.t("adminsPage.enabled"));
      })
      .catch((err) => {
        const serverErrorMessage = err.response?.data?.message;
        toast.error(serverErrorMessage || i18n.t("common.errorGeneric"));
      });
  },
}));
