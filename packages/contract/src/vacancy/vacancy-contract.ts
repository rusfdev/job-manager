import { route } from "../common/route.js";
import {
  CreateVacancyInput,
  DeleteVacancyInput,
  GetVacancyListInput,
  TransitionVacancyInput,
  UpdateVacancyInput,
  Vacancy,
  VacancyList,
} from "./vacancy.js";

export const vacancy = {
  list: route({ method: "GET", path: "/vacancies" })
    .input(GetVacancyListInput.optional())
    .output(VacancyList),
  create: route({ method: "POST", path: "/vacancies", successStatus: 201 })
    .errors({
      VACANCY_ALREADY_EXISTS: {},
      INVALID_VACANCY_DESCRIPTION: {},
    })
    .input(CreateVacancyInput)
    .output(Vacancy),
  update: route({ method: "PATCH", path: "/vacancies/{id}" })
    .errors({
      INVALID_VACANCY_DESCRIPTION: {},
    })
    .input(UpdateVacancyInput)
    .output(Vacancy),
  delete: route({ method: "DELETE", path: "/vacancies/{id}", successStatus: 204 }).input(
    DeleteVacancyInput,
  ),
  transition: route({ method: "POST", path: "/vacancies/{id}/transition" })
    .errors({
      INVALID_VACANCY_TRANSITION: {},
    })
    .input(TransitionVacancyInput)
    .output(Vacancy),
};
