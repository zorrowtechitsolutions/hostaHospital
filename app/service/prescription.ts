
import { api } from "./api";
import { getHospitalId } from "../../src/utils/auth";

export interface PrescriptionPayload {
  bookingId: number | string;
  doctorId: number | string;

  // Hospital-specific patient number only
  patientNumber?: number | string | null;
  userId?: number | string | null;

  // Server-generated; read-only
  prescriptionNumber?: number;
  prescriptionId?: string;

  patientName?: string;
  age?: number | string;
  contact?: string;
  gender?: string;

  hospitalName?: string;
  prescribedBy?: string;
  doctorName?: string;
  doctorSpecialization?: string;
  type?: string;

  complaint: string;
  medications: any;
  investigations: any;
  advice: string;

  design?: any[];
  canvasBg?: string;
  templateType?: string;

  next_consultation?: string;
  empty_stomach?: boolean;

  temperature?: number;
  pulse?: number;
  respiratoryRate?: number;
  spo2?: number;
  height?: number;
  weight?: number;
  bmi?: number;
  waist?: number;
  bsa?: number;

  hospitalId?: number | string;

  id?: number;
  createdAt?: string;
  updatedAt?: string;
  isDelete?: boolean;
  status?: string;
}

export interface PrescriptionResponse {
  success: boolean;
  message: string;
  data?: PrescriptionPayload | PrescriptionPayload[] | any;
  error?: string | null;
}

export interface PrescriptionListResponse {
  success: boolean;
  message?: string;
  data: PrescriptionPayload[];
  pagination?: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
  };
  error?: string | null;
}

export interface GetPrescriptionsParams {
  patientNumber?: number | string;
  userId?: number | string;
  doctorId?: number | string;
  bookingId?: number | string;
  page?: number;
  limit?: number;
  search_query?: string;
  hospitalId?: number | string;
}

export const prescriptionApi = api.injectEndpoints({
  endpoints: (builder) => ({

    // CREATE
    createPrescription: builder.mutation<
      PrescriptionResponse,
      PrescriptionPayload
    >({
      query: (data) => {
        const hospitalId = getHospitalId();

        const payload = {
          bookingId: data.bookingId,
          hospitalId,
          doctorId: data.doctorId,

          prescribedBy: data.doctorName || data.prescribedBy,
          doctorName: data.doctorName,
          doctorSpecialization: data.doctorSpecialization,

          patientName: data.patientName,
          age: data.age,
          contact: data.contact,
          gender: data.gender,

          // Never send patientId
          patientNumber: data.patientNumber,
          userId: data.userId,

          hospitalName: data.hospitalName,

          complaint: data.complaint,
          medications: data.medications,
          investigations: data.investigations,
          advice: data.advice,

          templateType: data.templateType,
          canvasBg: data.canvasBg,
          design: data.design,

          next_consultation: data.next_consultation,
          empty_stomach: data.empty_stomach,

          temperature: data.temperature,
          pulse: data.pulse,
          respiratoryRate: data.respiratoryRate,
          spo2: data.spo2,
          height: data.height,
          weight: data.weight,
          waist: data.waist,
        };

        return {
          url: "/prescription",
          method: "POST",
          body: payload,
        };
      },
      invalidatesTags: ["Prescription", "Patient"],
    }),

    // GET ALL PRESCRIPTIONS
    getPrescriptions: builder.query<
      PrescriptionListResponse,
      GetPrescriptionsParams
    >({
      query: (params = {}) => {
        const hospitalId = params.hospitalId ?? getHospitalId();

        const queryParams = new URLSearchParams();

        if (hospitalId != null) {
          queryParams.set("hospitalId", String(hospitalId));
        }

        // patientNumber remains available, but note the
        // backend GET filtering limitation explained below.
        if (params.patientNumber != null) {
          queryParams.set(
            "patientNumber",
            String(params.patientNumber)
          );
        }

        // Backend GET controller explicitly supports userId.
        if (params.userId != null) {
          queryParams.set("userId", String(params.userId));
        }

        if (params.doctorId != null) {
          queryParams.set("doctorId", String(params.doctorId));
        }

        if (params.bookingId != null) {
          queryParams.set("bookingId", String(params.bookingId));
        }

        if (params.page != null) {
          queryParams.set("page", String(params.page));
        }

        if (params.limit != null) {
          queryParams.set("limit", String(params.limit));
        }

        if (params.search_query) {
          queryParams.set("search_query", params.search_query);
        }

        return {
          url: `/prescription?${queryParams.toString()}`,
          method: "GET",
        };
      },

      providesTags: ["Prescription"],

      transformResponse: (response: any): PrescriptionListResponse => {
        if (
          response &&
          response.success !== undefined &&
          response.data !== undefined
        ) {
          return {
            ...response,
            data: Array.isArray(response.data)
              ? response.data
              : response.data
                ? [response.data]
                : [],
          };
        }

        if (Array.isArray(response)) {
          return {
            success: true,
            message: "Prescriptions fetched successfully",
            data: response,
          };
        }

        if (response?.rows && Array.isArray(response.rows)) {
          const totalItems = response.count || response.rows.length;

          return {
            success: true,
            message: "Prescriptions fetched successfully",
            data: response.rows,
            pagination: {
              totalItems,
              totalPages: Math.ceil(totalItems / 10),
              currentPage: 1,
              limit: 10,
            },
          };
        }

        return {
          success: false,
          message: "Unexpected response format",
          data: [],
          error: "Invalid response structure",
        };
      },
    }),

    // GET SINGLE PRESCRIPTION
    getPrescriptionById: builder.query<
      PrescriptionResponse,
      string | number
    >({
      query: (id) => ({
        url: `/prescription/${id}?hospitalId=${encodeURIComponent(
          String(getHospitalId())
        )}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [
        { type: "Prescription", id },
      ],
    }),

    // UPDATE
    updatePrescription: builder.mutation<
      PrescriptionResponse,
      { id: string | number; data: Partial<PrescriptionPayload> }
    >({
      query: ({ id, data }) => {
        const updateData: any = {
          ...data,
          hospitalId: getHospitalId(),
        };

        // Never send database patient ID.
        delete updateData.patientId;

        // Only send a real patient number if supplied.
        if (
          data.patientNumber === undefined ||
          data.patientNumber === null ||
          data.patientNumber === ""
        ) {
          delete updateData.patientNumber;
        }

        // Server-generated identifiers cannot be overwritten.
        delete updateData.prescriptionNumber;
        delete updateData.prescriptionId;

        return {
          url: `/prescription/${id}`,
          method: "PUT",
          body: updateData,
        };
      },
      invalidatesTags: (result, error, { id }) => [
        { type: "Prescription", id },
        "Prescription",
      ],
    }),

    // DELETE
    deletePrescription: builder.mutation<
      { success: boolean; message: string },
      string | number
    >({
      query: (id) => ({
        url: `/prescription/${id}?hospitalId=${encodeURIComponent(
          String(getHospitalId())
        )}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Prescription"],
    }),

    // RECOVER
    recoverPrescription: builder.mutation<
      { success: boolean; message: string; data?: PrescriptionPayload },
      string | number
    >({
      query: (id) => ({
        url: `/prescription/recover/${id}?hospitalId=${encodeURIComponent(
          String(getHospitalId())
        )}`,
        method: "PUT",
      }),
      invalidatesTags: (result, error, id) => [
        { type: "Prescription", id },
        "Prescription",
      ],
    }),
  }),
});

export const {
  useCreatePrescriptionMutation,
  useGetPrescriptionsQuery,
  useGetPrescriptionByIdQuery,
  useUpdatePrescriptionMutation,
  useDeletePrescriptionMutation,
  useRecoverPrescriptionMutation,
} = prescriptionApi;
