// mapping_by_description.js
// Logic mô tả mapping theo nghiệp vụ @mapping_by_description.md

function normalize(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

function containsAny(str, arr) {
  const check = normalize(str);
  return arr.some((kw) => check.includes(normalize(kw)));
}

/**
 * @param {string} description     // Mô tả hàng hóa
 * @param {string} currentCategory // Kết quả phân loại HS code map
 * @returns {string}               // Phân loại sau khi check mô tả
 */
function mapByDescription(description, currentCategory) {
  const desc = normalize(description);
  // --- Giấy in, viết ---
  if (
    containsAny(desc, ["duplex", "couche", "offset"]) &&
    currentCategory !== "Giấy in, viết"
  ) {
    return "Giấy in, viết";
  }

  // --- Giấy Tissue ---
  if (containsAny(desc, ["Giấy tissue"]) && currentCategory !== "Giấy Tissue") {
    return "Giấy Tissue";
  }



  // --- Giấy cuộn Carton lớp sóng: sửa lại nếu mô tả thuộc lớp sóng mà category đang là lớp mặt ---
  if (
    containsAny(desc, ["lớp sóng", "medium", "corrugated"]) &&
    !desc.includes("tạo lớp sóng") &&
    currentCategory === "Giấy cuộn Carton lớp mặt"
  ) {
    return "Giấy cuộn Carton lớp sóng";
  }
  // --- Giấy cuộn Carton lớp mặt (ưu tiên ghép nhiều keyword, loại trừ "lớp sóng") ---
  if (
    containsAny(desc, [
      "test liner",
      "testline",
      "giấy để tạo lớp sóng",
      "chipboard",
      "kraftline",
      "kraft line",
      "làm lớp mặt",
      "lớp mặt kt",
      "bìa lớp mặt",
      "giấy (bìa) lớp mặt",
      "giấy lớp mặt",
      "giấy carton lớp mặt",
      "sản xuất lớp mặt",
      // ghép sau
      "lớp mặt",
    ]) &&
    !desc.includes("sóng") &&
    currentCategory === "Giấy cuộn Carton lớp sóng"

    // dk keyword: TRUE
    // khong chua tu song: TRUE
    //
  ) {
    return "Giấy cuộn Carton lớp mặt";
  }

    // --- Tấm bìa carton ---
    if (
      containsAny(desc, ["tấm bìa", "tấm giấy"]) &&
      ["Giấy cuộn Carton lớp sóng", "Giấy cuộn Carton lớp mặt"].includes(
        currentCategory
      ) && !containsAny(desc, ["phôi"])
    ) {
      return "Tấm bìa carton";
    }
    if (
      containsAny(desc, ["tấm"]) &&
      ["Giấy cuộn Carton lớp sóng"].includes(
        currentCategory
      ) && !containsAny(desc, ["phôi"])
    ) {
      return "Tấm bìa carton";
    }


  // --- Nhóm "Khác" cho các trường hợp đặc biệt ---
  if (
    containsAny(desc, [
      "giấy nến",
      "giấy gói nến",
      "hút ẩm",
      "chống ẩm",
      "giấy lót",
    ]) &&
    ["Giấy cuộn Carton lớp sóng", "Giấy cuộn Carton lớp mặt"].includes(
      currentCategory
    ) &&
    !containsAny(desc, ["kraft"])
  ) {
    return "Khác";
  }

  if (
    containsAny(desc, ["bọc", "giấy gói", "vàng mã", "thờ cúng"]) &&
    !containsAny(desc, ["kraft"]) &&
    currentCategory === "Giấy cuộn Carton lớp sóng"
  ) {
    return "Khác";
  }

  // --- Giữ nguyên nếu không match rule mới ---
  return currentCategory || "N/A";
}

module.exports = mapByDescription;
