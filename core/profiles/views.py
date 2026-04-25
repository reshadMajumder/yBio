from rest_framework import viewsets, generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404
from .models import User, Profile, Block
from .serializers import UserSerializer, RegisterSerializer, ProfileSerializer, BlockSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = RegisterSerializer

class ProfileView(generics.RetrieveUpdateAPIView):
    """
    Dashboard API for managing the current user's profile.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ProfileSerializer

    def get_object(self):
        # Always return the authenticated user's profile
        return get_object_or_404(Profile, user=self.request.user)


class PublicProfileView(generics.RetrieveAPIView):
    """
    Public API for fetching a user's profile by their username.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = ProfileSerializer
    lookup_field = 'username'

    def get_object(self):
        username = self.kwargs.get('username')
        user = get_object_or_404(User, username=username)
        return get_object_or_404(Profile, user=user)


class BlockViewSet(viewsets.ModelViewSet):
    """
    Dashboard API for managing the current user's blocks.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = BlockSerializer

    def get_queryset(self):
        return Block.objects.filter(profile__user=self.request.user)

    def perform_create(self, serializer):
        profile = get_object_or_404(Profile, user=self.request.user)
        # Assign the new block to the user's profile
        serializer.save(profile=profile)

    @action(detail=False, methods=['post'])
    def reorder(self, request):
        """
        Expects a list of block IDs in the new order:
        [{"id": 1, "order": 0}, {"id": 2, "order": 1}]
        """
        blocks_data = request.data
        if not isinstance(blocks_data, list):
            return Response({"error": "Expected a list of block data."}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = get_object_or_404(Profile, user=self.request.user)
        for item in blocks_data:
            block_id = item.get('id')
            new_order = item.get('order')
            if block_id is not None and new_order is not None:
                Block.objects.filter(id=block_id, profile=profile).update(order=new_order)
                
        return Response({"status": "reordered"}, status=status.HTTP_200_OK)
