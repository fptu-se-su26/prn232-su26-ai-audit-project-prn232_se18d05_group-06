export const clearAuthSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  localStorage.removeItem('email');
};
