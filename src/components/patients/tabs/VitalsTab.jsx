// src/components/patients/tabs/VitalsTab.jsx
import React, { useState, useMemo } from "react";
import { MoreVertical, Eye, Trash2, Activity, Plus, X } from "lucide-react";
import { Button, Pagination } from "../../ui";
import CustomTimePicker from "../../ui/CustomTimePicker";
import DatePicker from "../../ui/DatePicker";
import { useGetDoctorsQuery } from "../../../../app/service/doctorApi";
import { useGetBookingsQuery } from "../../../../app/service/request";
import { useGetPrescriptionsQuery } from "../../../../app/service/prescription";
import { useGetVitalsQuery } from "../../../../app/service/vitals";
import { useCreateVitalMutation } from "../../../../app/service/vitals";
import { showSuccessToast, showErrorToast } from "../../ui/Toast";

// ============ SKELETON LOADING COMPONENTS ============
const SkeletonText = ({ width = "w-full", height = "h-4", className = "" }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${width} ${height} ${className}`}></div>
);

const SkeletonRow = () => (
  <tr className="border-b border-gray-100">
    <td className="px-6 py-4"><SkeletonText width="w-24" height="h-3" /></td>
    <td className="px-6 py-4"><SkeletonText width="w-20" height="h-3" /></td>
    <td className="px-6 py-4">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-gray-200 animate-pulse"></div>
        <SkeletonText width="w-28" height="h-3" />
      </div>
    </td>
    <td className="px-6 py-4"><SkeletonText width="w-24" height="h-3" /></td>
    <td className="px-6 py-4 text-right"><SkeletonText width="w-8" height="h-4" className="ml-auto" /></td>
  </tr>
);

const VitalsSkeleton = () => (
  <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm flex flex-col">
    <div className="flex justify-between items-center px-6 py-4 border-b bg-gray-50 flex-shrink-0">
      <div className="flex items-center gap-2">
        <SkeletonText width="w-32" height="h-5" />
        <SkeletonText width="w-8" height="h-5" className="rounded-full" />
      </div>
      <SkeletonText width="w-36" height="h-9" className="rounded-lg" />
    </div>
    <div className="flex flex-col min-h-[420px]">
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
            <tr>
              <th className="px-6 py-3"><SkeletonText width="w-12" height="h-3" /></th>
              <th className="px-6 py-3"><SkeletonText width="w-16" height="h-3" /></th>
              <th className="px-6 py-3"><SkeletonText width="w-20" height="h-3" /></th>
              <th className="px-6 py-3"><SkeletonText width="w-20" height="h-3" /></th>
              <th className="px-6 py-3 text-right w-16"></th>
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, index) => <SkeletonRow key={index} />)}
          </tbody>
        </table>
      </div>
      <div className="mt-auto px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex justify-between items-center">
          <SkeletonText width="w-32" height="h-3" />
          <div className="flex gap-2">
            {[...Array(5)].map((_, i) => <SkeletonText key={i} width="w-8" height="h-8" />)}
          </div>
        </div>
      </div>
    </div>
  </div>
);
// ============ END SKELETON LOADING COMPONENTS ============

const parseVital = (val) => {
  if (val === "" || val === null || val === undefined) return undefined;
  const n = Number(val);
  return isNaN(n) ? undefined : n;
};

const VITAL_FIELDS = [
  { key: "temperature", label: "Temperature", unit: "°F" },
  { key: "pulse", label: "Pulse", unit: "bpm" },
  { key: "respiratoryRate", label: "Respiratory Rate", unit: "rpm" },
  { key: "spo2", label: "SPO2", unit: "%" },
  { key: "height", label: "Height", unit: "cm" },
  { key: "weight", label: "Weight", unit: "kg" },
  { key: "bmi", label: "BMI", unit: "kg/m²" },
  { key: "waist", label: "Waist", unit: "cm" },
  { key: "bsa", label: "BSA", unit: "m²" },
];

const EMPTY_VITALS = VITAL_FIELDS.reduce((acc, f) => ({ ...acc, [f.key]: "" }), {});

const AddVitalsModal = ({
  isOpen,
  onClose,
  patientId,
  prescriptions,
  selectedDate,
  setSelectedDate,
  onSaved,
}) => {
  const [createVital, { isLoading }] = useCreateVitalMutation();
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState("");
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [form, setForm] = useState(EMPTY_VITALS);
  const [recordedTime, setRecordedTime] = useState("");

  if (!isOpen) return null;

  const handleChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleReset = () => {
    setForm(EMPTY_VITALS);
    setSelectedPrescriptionId("");
    setSelectedPrescription(null);
    setRecordedTime("");
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSave = async () => {
    if (!selectedPrescriptionId) {
      showErrorToast("Please select a prescription");
      return;
    }
    if (!patientId) {
      showErrorToast("Patient ID is missing");
      return;
    }

    try {
      await createVital({
        patientId: Number(patientId),
        prescriptionId: Number(selectedPrescriptionId),
        time: recordedTime || undefined,
        temperature: parseVital(form.temperature),
        pulse: parseVital(form.pulse),
        respiratoryRate: parseVital(form.respiratoryRate),
        spo2: parseVital(form.spo2),
        height: parseVital(form.height),
        weight: parseVital(form.weight),
        bmi: parseVital(form.bmi),
        waist: parseVital(form.waist),
        bsa: parseVital(form.bsa),
      }).unwrap();

      showSuccessToast("Vital record added");
      handleReset();
      onClose();
      if (onSaved) onSaved();
    } catch (err) {
      showErrorToast(err?.data?.message || "Failed to add vital record");
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h3 className="text-sm font-semibold text-gray-800">Add Vitals Record</h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filter Prescription Date
            </label>
            <DatePicker
              value={selectedDate}
              onChange={(isoDate) => {
                setSelectedDate(isoDate);
                setSelectedPrescriptionId("");
                setSelectedPrescription(null);
              }}
              mode="any"
              placeholder="DD/MM/YYYY"
              className="w-full h-9 px-3 border border-gray-300 rounded text-sm outline-none focus:ring-2 focus:ring-[#1C62A0]"
            />
          </div>

          <label className="block text-xs font-medium text-gray-700 mb-1">
            Prescription <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedPrescriptionId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedPrescriptionId(id);
              const selected = prescriptions.find(
                (p) => String(p.id || p._id || p.prescriptionId) === String(id)
              );
              setSelectedPrescription(selected || null);
            }}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1C62A0] mb-4"
          >
            <option value="">Select prescription</option>
            {prescriptions.map((p) => {
              const pid = p.id || p._id || p.prescriptionId;
              const label = p.prescriptionNumber
                ? `#PRS${String(p.prescriptionNumber).padStart(5, "0")}`
                : `Prescription ${pid}`;
              return (
                <option key={pid} value={pid}>
                  {label}
                </option>
              );
            })}
          </select>

          {selectedPrescription && (
            <p className="text-xs text-gray-600 mb-3">
              Prescription Date:{" "}
              {selectedPrescription.createdAt
                ? new Date(selectedPrescription.createdAt).toLocaleDateString("en-GB")
                : "Date not available"}
            </p>
          )}

          <div className="mb-3">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Time of Vitals
            </label>
            <CustomTimePicker
              value={recordedTime}
              onChange={setRecordedTime}
              placeholder="Select time (optional)"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {VITAL_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-[10px] font-medium text-gray-600 mb-0.5">
                  {f.label} <span className="text-gray-400">({f.unit})</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={form[f.key]}
                  onChange={(e) => handleChange(f.key, e.target.value)}
                  className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-[#1C62A0]"
                  placeholder="—"
                />
              </div>
            ))}
          </div>

          <p className="text-[10px] text-gray-400 mt-3">
            💡 This will create a <strong>new</strong> vital record under the selected prescription.
            The existing records will not be modified.
          </p>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t bg-gray-50">
          <button
            onClick={handleClose}
            className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isLoading || !selectedPrescriptionId}
            className="px-3 py-1.5 text-xs bg-[#1C62A0] text-white rounded hover:bg-[#17518a] disabled:opacity-50"
          >
            {isLoading ? "Saving…" : "Save Vital"}
          </button>
        </div>
      </div>
    </div>
  );
};

const VitalsTab = ({
  patient,
  prescription,
  handleViewVitalDetails,
  handleDeleteClick,
  openMenu,
  setOpenMenu,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [showAddVitals, setShowAddVitals] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");

  const { data: doctorsData, isLoading: doctorsLoading } = useGetDoctorsQuery();
  const { data: bookingResponse, isLoading: bookingLoading } = useGetBookingsQuery({});

  const patientId = patient?.id || patient?.patientId;

  const {
    data: prescriptionsResponse,
    isLoading: prescriptionsLoading,
  } = useGetPrescriptionsQuery(
    { patientId },
    { skip: !patientId }
  );

  const {
    data: vitalsResponse,
    isLoading: vitalsLoading,
    isFetching: vitalsFetching,
    refetch: refetchVitals,
  } = useGetVitalsQuery(
    {
      patientId,
      prescriptionId: prescription?.id || prescription?.prescriptionId,
      date: selectedDate || undefined,
      page: currentPage,
      limit: itemsPerPage,
    },
    { skip: !patientId }
  );

  const vitalsList = useMemo(() => {
    if (vitalsResponse) {
      if (Array.isArray(vitalsResponse)) return vitalsResponse;
      if (Array.isArray(vitalsResponse.data)) return vitalsResponse.data;
      if (Array.isArray(vitalsResponse.vitals)) return vitalsResponse.vitals;
      if (Array.isArray(vitalsResponse.result)) return vitalsResponse.result;
      if (Array.isArray(vitalsResponse.data?.result)) return vitalsResponse.data.result;
    }
    return patient?.vitalsList || [];
  }, [vitalsResponse, patient?.vitalsList]);

  const bookingsList = useMemo(() => {
    if (!bookingResponse) return [];
    if (Array.isArray(bookingResponse)) return bookingResponse;
    if (Array.isArray(bookingResponse.data)) return bookingResponse.data;
    if (Array.isArray(bookingResponse.bookings)) return bookingResponse.bookings;
    if (Array.isArray(bookingResponse.result)) return bookingResponse.result;
    if (Array.isArray(bookingResponse.data?.result)) return bookingResponse.data.result;
    return [];
  }, [bookingResponse]);

  const doctorsList = useMemo(() => {
    if (!doctorsData) return [];
    if (Array.isArray(doctorsData)) return doctorsData;
    if (Array.isArray(doctorsData.data)) return doctorsData.data;
    if (Array.isArray(doctorsData.doctors)) return doctorsData.doctors;
    if (Array.isArray(doctorsData.result)) return doctorsData.result;
    return [];
  }, [doctorsData]);

  const prescriptionsList = useMemo(() => {
    if (!prescriptionsResponse) return [];
    if (Array.isArray(prescriptionsResponse)) return prescriptionsResponse;
    if (Array.isArray(prescriptionsResponse.data)) return prescriptionsResponse.data;
    if (Array.isArray(prescriptionsResponse.prescriptions)) return prescriptionsResponse.prescriptions;
    if (Array.isArray(prescriptionsResponse.result)) return prescriptionsResponse.result;
    return [];
  }, [prescriptionsResponse]);

  const patientPrescriptions = useMemo(() => {
    return prescriptionsList.filter((p) => {
      if (String(p.patientId) !== String(patientId)) return false;
      if (!selectedDate) return true;
      const prescriptionDate = p.createdAt
        ? new Date(p.createdAt).toLocaleDateString("en-CA")
        : "";
      return prescriptionDate === selectedDate;
    });
  }, [prescriptionsList, patientId, selectedDate]);

  const getNestedValue = (obj, path, defaultValue = null) => {
    if (!obj) return defaultValue;
    const keys = path.split(".");
    let current = obj;
    for (const key of keys) {
      if (current === null || current === undefined || typeof current !== "object") return defaultValue;
      current = current[key];
    }
    return current !== undefined && current !== null ? current : defaultValue;
  };

  const mappedVitalsList = useMemo(() => {
    if (!vitalsList || vitalsList.length === 0) return [];

    return vitalsList.map((item) => {
      let doctor = null;
      let doctorName = null;
      let doctorSpecialization = null;

      const possibleDoctorIds = [
        item.doctorId, item.doctor_id,
        getNestedValue(item, "doctor.id"),
        getNestedValue(item, "doctor.doctorId"),
        getNestedValue(item, "fullData.doctorId"),
        getNestedValue(item, "fullData.doctor_id"),
        getNestedValue(item, "consultation.doctorId"),
        getNestedValue(item, "consultation.doctor_id"),
        getNestedValue(item, "prescription.doctorId"),
        getNestedValue(item, "prescription.doctor_id"),
        getNestedValue(item, "appointment.doctorId"),
        getNestedValue(item, "appointment.doctor_id"),
      ].filter((id) => id !== null && id !== undefined && id !== "" && id !== "null" && id !== "undefined");

      const possibleDoctorNames = [
        item.doctorName, item.doctor_name,
        getNestedValue(item, "doctor.name"),
        getNestedValue(item, "doctor.displayName"),
        getNestedValue(item, "doctor.doctorName"),
        getNestedValue(item, "fullData.doctorName"),
        getNestedValue(item, "fullData.doctor_name"),
        getNestedValue(item, "consultation.doctorName"),
        getNestedValue(item, "consultation.doctor_name"),
        getNestedValue(item, "prescription.doctorName"),
        getNestedValue(item, "prescription.doctor_name"),
        getNestedValue(item, "appointment.doctorName"),
        getNestedValue(item, "appointment.doctor_name"),
      ].filter((name) => name && name !== "Dr. Unknown" && name !== "null" && name !== "undefined");

      const possibleSpecializations = [
        item.specialization, item.department, item.doctorSpecialization, item.doctor_specialization,
        getNestedValue(item, "doctor.specialization"),
        getNestedValue(item, "doctor.department"),
        getNestedValue(item, "fullData.specialization"),
        getNestedValue(item, "fullData.department"),
        getNestedValue(item, "consultation.specialization"),
        getNestedValue(item, "consultation.department"),
        getNestedValue(item, "prescription.specialization"),
        getNestedValue(item, "prescription.department"),
        getNestedValue(item, "appointment.specialization"),
        getNestedValue(item, "appointment.department"),
      ].filter((s) => s !== null && s !== undefined && s !== "" && s !== "null" && s !== "undefined");

      if (possibleDoctorIds.length > 0 && doctorsList.length > 0) {
        for (const id of possibleDoctorIds) {
          const found = doctorsList.find((doc) => {
            const docId = doc.id || doc._id || doc.doctorId;
            return String(docId) === String(id);
          });
          if (found) { doctor = found; break; }
        }
      }

      if (!doctor && possibleDoctorNames.length > 0 && doctorsList.length > 0) {
        for (const name of possibleDoctorNames) {
          const search = String(name).toLowerCase().trim();
          const found = doctorsList.find((doc) => {
            const a = (doc.displayName || doc.name || doc.doctorName || "").toLowerCase().trim();
            const b = (doc.fullName || "").toLowerCase().trim();
            return a === search || b === search;
          });
          if (found) { doctor = found; break; }
        }
      }

      if (!doctor) {
        const bookingIds = [
          item.bookingId, item.booking_id,
          getNestedValue(item, "fullData.bookingId"),
          getNestedValue(item, "fullData.booking_id"),
          getNestedValue(item, "consultation.bookingId"),
          getNestedValue(item, "consultation.booking_id"),
          getNestedValue(item, "appointment.bookingId"),
          getNestedValue(item, "appointment.booking_id"),
        ].filter((id) => id !== null && id !== undefined && id !== "" && id !== "null" && id !== "undefined");

        if (bookingIds.length > 0 && bookingsList.length > 0) {
          for (const bookingId of bookingIds) {
            const booking = bookingsList.find((b) => {
              const bId = b.id || b._id || b.bookingId || b.booking_id;
              return String(bId) === String(bookingId);
            });
            if (booking) {
              const bName = booking.doctor_name || booking.doctorName || booking.displayName ||
                getNestedValue(booking, "doctor.name") || getNestedValue(booking, "doctor.displayName");
              const bSpec = booking.department || booking.specialization || booking.doctor_department ||
                getNestedValue(booking, "doctor.specialization") || getNestedValue(booking, "doctor.department");

              if (bName && doctorsList.length > 0) {
                const search = String(bName).toLowerCase().trim();
                const found = doctorsList.find((doc) => {
                  const n = (doc.displayName || doc.name || doc.doctorName || "").toLowerCase().trim();
                  return n === search || n.includes(search) || search.includes(n);
                });
                if (found) { doctor = found; break; }
              }
              if (!doctor && bName) { doctorName = bName; doctorSpecialization = bSpec; break; }
            }
          }
        }
      }

      if (!doctor && !doctorName) {
        const consultation = item.consultation || getNestedValue(item, "fullData.consultation");
        if (consultation) {
          const name = consultation.doctorName || consultation.doctor_name ||
            getNestedValue(consultation, "doctor.name") || getNestedValue(consultation, "doctor.displayName");
          const spec = consultation.specialization || consultation.department;
          if (name && doctorsList.length > 0) {
            const search = String(name).toLowerCase().trim();
            const found = doctorsList.find((doc) => {
              const n = (doc.displayName || doc.name || doc.doctorName || "").toLowerCase().trim();
              return n === search || n.includes(search) || search.includes(n);
            });
            if (found) doctor = found;
          }
          if (!doctor && name) { doctorName = name; doctorSpecialization = spec || "General Medicine"; }
        }
      }

      if (!doctor && !doctorName) {
        const prescription = item.prescription || getNestedValue(item, "fullData.prescription");
        if (prescription) {
          const name = prescription.doctorName || prescription.doctor_name || prescription.prescribedBy;
          const spec = prescription.specialization || prescription.department;
          if (name) {
            if (doctorsList.length > 0) {
              const search = String(name).toLowerCase().trim();
              const found = doctorsList.find((doc) => {
                const n = (doc.displayName || doc.name || doc.doctorName || "").toLowerCase().trim();
                return n === search || n.includes(search) || search.includes(n);
              });
              if (found) doctor = found;
            }
            if (!doctor) { doctorName = name; doctorSpecialization = spec || "General Medicine"; }
          }
        }
      }

      if (!doctor && !doctorName) {
        const prescriptionId =
          item.prescriptionId || item.prescription_id ||
          getNestedValue(item, "fullData.prescriptionId") ||
          getNestedValue(item, "fullData.prescription_id") ||
          getNestedValue(item, "prescription.id") ||
          getNestedValue(item, "fullData.prescription.id");

        if (prescriptionId && prescriptionsList.length > 0) {
          const prescription = prescriptionsList.find((p) => {
            const pId = p.id || p._id || p.prescriptionId || p.prescription_id;
            return String(pId) === String(prescriptionId);
          });

          if (prescription) {
            const doctorId =
              prescription.doctorId ||
              prescription.doctor_id ||
              prescription.doctor?.id ||
              prescription.doctor?.doctorId;

            const matchedDoctor = doctorsList.find((doc) => {
              const id = doc.id || doc._id || doc.doctorId;
              return String(id) === String(doctorId);
            });

            const name =
              matchedDoctor?.displayName ||
              matchedDoctor?.name ||
              matchedDoctor?.doctorName ||
              prescription.doctorName ||
              prescription.doctor_name ||
              prescription.doctor?.displayName ||
              prescription.doctor?.name ||
              prescription.prescribedBy;

            const spec =
              matchedDoctor?.specialization ||
              matchedDoctor?.department ||
              prescription.doctorSpecialization ||
              prescription.specialization ||
              prescription.department ||
              prescription.doctor?.specialization ||
              prescription.doctor?.department;

            if (name) {
              doctorName = name;
              doctorSpecialization = spec || "General Medicine";
            }
          }
        }
      }

      if (doctor) {
        doctorName = doctor.displayName || doctor.name || doctor.doctorName || "Dr. Unknown";
        doctorSpecialization = doctor.specialization || doctor.department || "General Medicine";
      } else if (!doctorName) {
        doctorName = possibleDoctorNames[0] || "Dr. Unknown";
        doctorSpecialization = possibleSpecializations[0] || "General Medicine";
      }

      return {
        ...item,
        doctorName,
        doctorSpecialization,
        department: doctorSpecialization,
      };
    });
  }, [vitalsList, doctorsList, bookingsList, prescriptionsList]);

  const totalItems = mappedVitalsList.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedVitals = mappedVitalsList.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const formatDate = (item) => {
    const sources = [
      item.date, item.recordedDate, item.recorded_date,
      getNestedValue(item, "fullData.date"),
      getNestedValue(item, "fullData.recordedDate"),
      getNestedValue(item, "createdAt"),
    ];
    const valid = sources.find((d) => d !== null && d !== undefined && d !== "" && d !== "null" && d !== "undefined");
    if (valid) {
      try {
        const dateObj = new Date(valid);
        if (!isNaN(dateObj.getTime())) {
          return dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
        }
      } catch (e) {}
      return valid;
    }
    return "Date not available";
  };

  const formatTime = (item) => {
    const sources = [
      item.time, item.recordedTime, item.recorded_time,
      getNestedValue(item, "fullData.time"),
      getNestedValue(item, "fullData.recordedTime"),
      getNestedValue(item, "createdAt"),
    ];
    const valid = sources.find((t) => t !== null && t !== undefined && t !== "" && t !== "null" && t !== "undefined");
    if (valid) {
      try {
        const dateObj = new Date(valid);
        if (!isNaN(dateObj.getTime())) {
          return dateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
        }
      } catch (e) {}
      return valid;
    }
    return null;
  };

  if (doctorsLoading || bookingLoading || prescriptionsLoading || vitalsLoading) {
    return <VitalsSkeleton />;
  }

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
        {/* Header with date filter + Add Vitals button (styled exactly like LabResultsTab) */}
        <div className="flex justify-between items-center px-6 py-4 border-b bg-gray-50">
          <h2 className="text-sm font-semibold text-gray-700">
            Total Vitals Records
            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded ml-2">
              {totalItems}
            </span>
            {vitalsFetching && (
              <span className="ml-2 text-xs text-gray-400 animate-pulse">refreshing…</span>
            )}
          </h2>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-600">Filter by date:</label>
            <DatePicker
              value={selectedDate}
              onChange={(isoDate) => {
                setSelectedDate(isoDate);
                setCurrentPage(1);
              }}
              mode="any"
              placeholder="DD/MM/YYYY"
              className="w-40 h-9 px-3 border border-gray-300 rounded text-xs outline-none focus:ring-2 focus:ring-[#1C62A0]"
            />
            {selectedDate && (
              <button
                onClick={() => {
                  setSelectedDate("");
                  setCurrentPage(1);
                }}
                className="text-xs text-red-600 hover:underline"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => setShowAddVitals(true)}
              className="px-4 py-2 bg-[#1C62A0] text-white rounded-lg cursor-pointer hover:bg-[#154f7a] transition-colors flex items-center gap-2 text-sm"
            >
              <Plus size={16} />
              Add Vitals
            </button>
          </div>
        </div>

        {totalItems === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Activity size={32} className="text-gray-400" />
            </div>
            <p className="text-gray-500">No vital records found</p>
            <p className="text-sm text-gray-400 mt-1">Vitals will appear here after consultation</p>
            <button
              onClick={() => setShowAddVitals(true)}
              className="mt-4 px-4 py-2 bg-[#1C62A0] text-white rounded-lg cursor-pointer hover:bg-[#154f7a] transition-colors flex items-center gap-2 text-sm mx-auto"
            >
              <Plus size={16} />
              Add First Vitals Record
            </button>
          </div>
        ) : (
          <div className="flex flex-col min-h-[420px]">
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Time of Vitals</th>
                    <th className="px-6 py-3">Doctor Name</th>
                    <th className="px-6 py-3">Specialization</th>
                    <th className="px-6 py-3 text-right w-16"></th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedVitals.map((item, index) => (
                    <tr
                      key={item.id || item._id || index}
                      className="hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100"
                      onClick={() => handleViewVitalDetails(item)}
                    >
                      <td className="px-6 py-4 text-gray-600">{formatDate(item)}</td>
                      <td className="px-6 py-4 text-gray-600">{formatTime(item) || "Time not available"}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800">{item.doctorName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-500 text-xs">{item.department}</span>
                      </td>
                      <td className="px-6 py-4 text-right relative action-menu-container">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu(openMenu === `vitals-${item.id || item._id}` ? null : `vitals-${item.id || item._id}`);
                          }}
                          className="p-2"
                        >
                          <MoreVertical size={16} className="text-gray-500" />
                        </Button>
                        {openMenu === `vitals-${item.id || item._id}` && (
                          <div className="absolute right-0 mt-2 w-44 bg-white border border-gray-200 rounded-md shadow-lg z-50 py-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewVitalDetails(item);
                                setOpenMenu(null);
                              }}
                              className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                              <Eye size={15} /> View Details
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClick("vital", item.id || item._id, `vitals from ${formatDate(item)}`);
                                setOpenMenu(null);
                              }}
                              className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-50"
                            >
                              <Trash2 size={15} /> Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination — matches VitalsTab/LabResultsTab style */}
            {totalPages > 0 && (
              <div className="mt-auto px-6 py-4 bg-gray-50 border-t border-gray-200">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  totalItems={totalItems}
                  itemsPerPage={itemsPerPage}
                  itemLabel="vital records"
                />
              </div>
            )}
          </div>
        )}
      </div>

      <AddVitalsModal
        isOpen={showAddVitals}
        onClose={() => setShowAddVitals(false)}
        patientId={patient?.id || patient?.patientId}
        prescriptions={patientPrescriptions}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        onSaved={() => {
          if (refetchVitals) refetchVitals();
        }}
      />
    </>
  );
};

export default VitalsTab;