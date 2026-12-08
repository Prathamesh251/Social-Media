import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import LoadingSpinner from "./LoadingSpinner";
import { uiActions } from "../store/uiSlice";

const ProtectedRoute = ({ children }) => {
  const dispatch = useDispatch();
  const { isAuthenticated, checkingSession } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (!checkingSession && !isAuthenticated) {
      dispatch(uiActions.openAuthModal("login"));
      dispatch(
        uiActions.addToast({
          message: "Please sign in to access that page.",
          type: "danger",
        })
      );
    }
  }, [checkingSession, isAuthenticated, dispatch]);

  if (checkingSession) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
