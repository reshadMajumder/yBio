from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegisterView,
    ProfileView,
    PublicProfileView,
    BlockViewSet,
    AIDesignGenerateView,
    AIDesignApplyView,
    AIHTMLDesignGenerateView,
    AIHTMLDesignListView,
    AIHTMLDesignApplyView,
    AIHTMLUseTraditionalView,
)
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

router = DefaultRouter()
# router.register(r'dashboard/profile', ProfileViewSet, basename='dashboard-profile')
router.register(r'dashboard/blocks', BlockViewSet, basename='dashboard-blocks')

urlpatterns = [
    # Auth
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Public Profile
    path('profile/<str:username>/', PublicProfileView.as_view(), name='public-profile'),
    
    # Dashboard (Profile & Blocks CRUD)
    path('dashboard/profile/', ProfileView.as_view(), name='dashboard-profile'),
    path('dashboard/design/generate/', AIDesignGenerateView.as_view(), name='dashboard-design-generate'),
    path('dashboard/design/apply/', AIDesignApplyView.as_view(), name='dashboard-design-apply'),
    path('dashboard/design-html/generate/', AIHTMLDesignGenerateView.as_view(), name='dashboard-design-html-generate'),
    path('dashboard/design-html/', AIHTMLDesignListView.as_view(), name='dashboard-design-html-list'),
    path('dashboard/design-html/apply/', AIHTMLDesignApplyView.as_view(), name='dashboard-design-html-apply'),
    path('dashboard/design-html/use-traditional/', AIHTMLUseTraditionalView.as_view(), name='dashboard-design-html-use-traditional'),
    path('', include(router.urls)),
]
