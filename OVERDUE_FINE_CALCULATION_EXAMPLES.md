# KCMI Library Overdue Fine Calculation Examples

## 📚 **Fine Calculation Rules**

### **Student Borrowing Limits:**

- **Maximum Books:** 3 books at a time
- **Borrowing Period:** 3 days per book
- **Fine Start:** After 3 days

### **Teacher Borrowing Limits:**

- **Maximum Books:** Multiple books allowed
- **Borrowing Period:** Until end of semester
- **Fine Start:** After semester ends

### **Fine Structure:**

- **Days 1-25:** ₱2 first day, ₱1 each additional day
- **Day 26 onwards:** ₱25 per day (accumulating: ₱25, ₱50, ₱75, etc.)

---

## 💰 **Fine Calculation Examples**

### **Example 1: Student - 5 Days Overdue**

```
Day 1: ₱2 (first day)
Day 2: ₱1
Day 3: ₱1
Day 4: ₱1
Day 5: ₱1
Total Fine: ₱6
```

### **Example 2: Student - 15 Days Overdue**

```
Day 1: ₱2 (first day)
Day 2-15: ₱1 × 14 days = ₱14
Total Fine: ₱2 + ₱14 = ₱16
```

### **Example 3: Student - 25 Days Overdue**

```
Day 1: ₱2 (first day)
Day 2-25: ₱1 × 24 days = ₱24
Total Fine: ₱2 + ₱24 = ₱26
```

### **Example 4: Student - 30 Days Overdue**

```
Day 1: ₱2 (first day)
Day 2-25: ₱1 × 24 days = ₱24
Day 26: ₱25
Day 27: ₱25
Day 28: ₱25
Day 29: ₱25
Day 30: ₱25
Total Fine: ₱2 + ₱24 + (₱25 × 5) = ₱151
```

### **Example 5: Student - 35 Days Overdue**

```
Day 1: ₱2 (first day)
Day 2-25: ₱1 × 24 days = ₱24
Day 26-35: ₱25 × 10 days = ₱250
Total Fine: ₱2 + ₱24 + ₱250 = ₱276
```

---

## 📊 **Fine Calculation Formula**

### **For Days 1-25:**

```
Fine = ₱2 + (daysOverdue - 1) × ₱1
```

### **For Days 26+:**

```
Fine = ₱26 + (daysOverdue - 25) × ₱25
```

### **Complete Formula:**

```javascript
function calculateFine(daysOverdue) {
  if (daysOverdue <= 0) return 0;

  if (daysOverdue <= 25) {
    // Days 1-25: ₱2 first day, ₱1 each additional day
    return 2 + (daysOverdue - 1);
  } else {
    // Day 26 onwards: ₱25 per day (accumulating)
    const baseFine = 2 + 24; // ₱2 + 24 days × ₱1 = ₱26
    const additionalDays = daysOverdue - 25;
    const additionalFine = additionalDays * 25; // ₱25 per additional day
    return baseFine + additionalFine;
  }
}
```

---

## 🔢 **Quick Reference Table**

| Days Overdue | Fine Amount | Calculation            |
| ------------ | ----------- | ---------------------- |
| 1            | ₱2          | ₱2 (first day)         |
| 2            | ₱3          | ₱2 + ₱1                |
| 3            | ₱4          | ₱2 + ₱1 + ₱1           |
| 5            | ₱6          | ₱2 + ₱1 + ₱1 + ₱1 + ₱1 |
| 10           | ₱11         | ₱2 + (9 × ₱1)          |
| 15           | ₱16         | ₱2 + (14 × ₱1)         |
| 20           | ₱21         | ₱2 + (19 × ₱1)         |
| 25           | ₱26         | ₱2 + (24 × ₱1)         |
| 26           | ₱51         | ₱26 + ₱25              |
| 27           | ₱76         | ₱26 + (2 × ₱25)        |
| 30           | ₱151        | ₱26 + (5 × ₱25)        |
| 35           | ₱276        | ₱26 + (10 × ₱25)       |
| 40           | ₱401        | ₱26 + (15 × ₱25)       |

---

## 📱 **Mobile App Implementation**

### **Frontend Display:**

- Show days overdue prominently
- Display fine amount in large, bold text
- Use color coding for urgency levels
- Show fine breakdown if needed

### **Backend Calculation:**

- Automatically calculate fines based on days overdue
- Apply KCMI rules consistently
- Handle edge cases (negative days, very long overdue periods)
- Store calculated fines in database

### **User Experience:**

- Clear explanation of fine structure
- Real-time fine calculation
- Payment options for accumulated fines
- Receipt generation with fine breakdown

---

## ⚠️ **Important Notes**

1. **Fine Accumulation:** After day 25, fines increase dramatically (₱25/day)
2. **Student Limits:** Maximum 3 books prevents excessive fine accumulation
3. **Teacher Limits:** Semester-based borrowing reduces overdue issues
4. **Payment Tracking:** All payments are logged with transaction history
5. **Fine Status:** Fines can be PAID, PARTIAL, or UNPAID

---

**This fine calculation system ensures fair penalties while encouraging timely book returns!** 📚✅
